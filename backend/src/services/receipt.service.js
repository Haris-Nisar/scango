const crypto = require('crypto');
const { db } = require('../config/firebase');
const logger = require('../config/logger');
const { SESSION_STATUS } = require('../constants/sessionStatus');
const { createReceiptQrPayload, verifyReceiptQrPayload } = require('../utils/cryptoHelper');

/**
 * Cryptographic QR Receipt Signing Service
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14.5 & 19
 * and docs/SECURITY_AND_ACCESS.md Section 13
 */
class ReceiptService {
  constructor() {
    this.qrHmacSecret = process.env.RECEIPT_HMAC_SECRET || process.env.QR_HMAC_SECRET;
    if (!this.qrHmacSecret && process.env.NODE_ENV === 'production') {
      throw new Error('RECEIPT_HMAC_SECRET is required in production');
    }
    this.qrHmacSecret ||= 'scan_and_go_qr_hmac_secret_2026';
  }

  /**
   * Generates a cryptographically signed exit QR receipt for a paid shopping session
   * Persists receipt metadata to shopping_sessions and the receipts collection
   * 
   * @param {string} sessionId
   * @param {Object} [user=null] Optional requesting user context for RBAC checks
   * @returns {Promise<Object>} Generated receipt record
   */
  async generateReceipt(sessionId, user = null) {
    if (!sessionId) {
      const err = new Error('session_id is required to generate QR receipt');
      err.code = 'VALIDATION_FAILED';
      err.statusCode = 400;
      throw err;
    }

    // 1. Fetch shopping session
    const sessionRef = db.collection('shopping_sessions').doc(sessionId);
    return db.runTransaction(async tx => {
      const sessionSnap = await tx.get(sessionRef);

      if (!sessionSnap.exists) {
        const err = new Error(`Shopping session [${sessionId}] not found`);
        err.code = 'SESSION_NOT_FOUND';
        err.statusCode = 404;
        throw err;
      }

      const session = sessionSnap.data();

      // 2. Validate customer access boundary if invoked by customer
      if (user && user.role === 'CUSTOMER' && session.customer_uid !== user.uid) {
        const err = new Error('Unauthorized to access or generate receipt for this session');
        err.code = 'FORBIDDEN_SESSION_ACCESS';
        err.statusCode = 403;
        throw err;
      }

      // 3. Status pre-condition: Must be in PAID or EXIT_CLEARED status
      if (session.status !== SESSION_STATUS.PAID && session.status !== SESSION_STATUS.EXIT_CLEARED) {
        const err = new Error(`Cannot generate QR receipt for unpaid session. Current status: [${session.status}]`);
        err.code = 'SESSION_NOT_PAID';
        err.statusCode = 400;
        throw err;
      }

      // 4. Idempotency: Return existing receipt if already signed
      if (session.receipt?.receipt_token && this.verifyReceipt(session.receipt.raw_qr_payload).isValid) {
        logger.info(`[ReceiptService] Idempotent receipt lookup for session [${sessionId}]`);
        return {
          session_id: sessionId,
          ...session.receipt,
          items: session.items || [],
          subtotal: session.subtotal,
          tax: session.tax_amount ?? session.tax ?? 0,
          payment_method: session.payment_method,
          total_amount: session.total_amount,
          paid_at: session.paid_at,
          is_idempotent: true,
        };
      }

      // 5. Generate UUID token and receipt number
      const receiptToken = crypto.randomUUID();
      const cleanId = sessionId.replace(/^SE-|-AU$/g, '');
      const receiptNo = `${cleanId}-SE`;
      const nowIso = new Date().toISOString();
      const paidTimestamp = Math.floor(new Date(session.paid_at || nowIso).getTime() / 1000);
      const paidAmount = Number(session.total_amount || 0);

      // 6. Compute HMAC-SHA256 signature and raw QR payload
      const rawQrPayload = createReceiptQrPayload(
        {
          sessionId,
          receiptNo,
          receiptToken,
          paidAmount,
          paidTimestamp,
        },
        this.qrHmacSecret
      );

      const parts = rawQrPayload.split('.');
      const signature = parts[parts.length - 1];

      // 7. Construct receipt document
      const receiptData = {
        receipt_token: receiptToken,
        receipt_no: receiptNo,
        signature: signature,
        raw_qr_payload: rawQrPayload,
        issued_at: nowIso,
        is_redeemed: false,
        cleared_at: null,
        guard_uid: null,
      };

      // 8. Atomically persist to shopping_sessions
      tx.update(sessionRef, {
        receipt: receiptData,
        receipt_id: receiptNo,
        updated_at: nowIso,
      });

      // 9. Persist to dedicated receipts collection
      tx.set(db.collection('receipts').doc(receiptNo), {
        receipt_no: receiptNo,
        session_id: sessionId,
        customer_uid: session.customer_uid,
        customer_name: session.customer_name || 'Customer',
        total_amount: paidAmount,
        subtotal: session.subtotal || 0,
        tax: session.tax_amount ?? session.tax ?? 0,
        items: session.items || [],
        payment_method: session.payment_method || 'UNKNOWN',
        paid_at: session.paid_at || nowIso,
        issued_at: nowIso,
        receipt_token: receiptToken,
        signature: signature,
        raw_qr_payload: rawQrPayload,
        is_redeemed: false,
        cleared_at: null,
        guard_uid: null,
      });

      // 10. Record immutable audit log
      tx.set(db.collection('audit_logs').doc(), {
        log_id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        session_id: sessionId,
        action: 'QR_RECEIPT_GENERATED',
        event_type: 'QR_RECEIPT_GENERATED',
        performed_by: session.customer_uid || (user ? user.uid : 'SYSTEM'),
        user_role: 'SYSTEM',
        details: {
          receipt_no: receiptNo,
          receipt_token: receiptToken,
          amount: paidAmount,
        },
        timestamp: nowIso,
      });

      logger.info(`[ReceiptService] Cryptographic QR receipt generated for session [${sessionId}] (Receipt: ${receiptNo})`);

      return {
        session_id: sessionId,
        receipt_no: receiptNo,
        receipt_token: receiptToken,
        signature: signature,
        raw_qr_payload: rawQrPayload,
        items: session.items || [],
        subtotal: session.subtotal,
        tax: session.tax_amount ?? session.tax ?? 0,
        payment_method: session.payment_method,
        total_amount: paidAmount,
        paid_at: session.paid_at || nowIso,
        issued_at: nowIso,
        is_redeemed: false,
      };
    });
  }

  /**
   * Retrieves signed receipt details for a shopping session
   * Generates receipt on-the-fly if session is PAID but receipt was not created yet
   * 
   * @param {string} sessionId
   * @param {Object} [user=null]
   * @returns {Promise<Object>}
   */
  async getReceipt(sessionId, user = null) {
    if (!sessionId) {
      const err = new Error('session_id is required');
      err.code = 'VALIDATION_FAILED';
      err.statusCode = 400;
      throw err;
    }

    const sessionSnap = await db.collection('shopping_sessions').doc(sessionId).get();
    if (!sessionSnap.exists) {
      const err = new Error(`Shopping session [${sessionId}] not found`);
      err.code = 'SESSION_NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }

    const session = sessionSnap.data();

    if (user && user.role === 'CUSTOMER' && session.customer_uid !== user.uid) {
      const err = new Error('Unauthorized to view receipt for this session');
      err.code = 'FORBIDDEN_SESSION_ACCESS';
      err.statusCode = 403;
      throw err;
    }

    if ((session.status === SESSION_STATUS.PAID || session.status === SESSION_STATUS.EXIT_CLEARED) &&
        session.receipt?.receipt_token && this.verifyReceipt(session.receipt.raw_qr_payload).isValid) {
      return {
        session_id: sessionId,
        ...session.receipt,
        customer_name: session.customer_name,
        total_amount: session.total_amount,
        subtotal: session.subtotal,
        tax: session.tax_amount ?? session.tax ?? 0,
        items: session.items,
        payment_method: session.payment_method,
        paid_at: session.paid_at,
      };
    }

    // If session is PAID, generate receipt now
    if (session.status === SESSION_STATUS.PAID || session.status === SESSION_STATUS.EXIT_CLEARED) {
      return this.generateReceipt(sessionId, user);
    }

    const err = new Error(`Session [${sessionId}] is not paid. Receipt is not available.`);
    err.code = 'SESSION_NOT_PAID';
    err.statusCode = 400;
    throw err;
  }

  /**
   * Cryptographically verifies receipt QR payload using timing-safe HMAC validation
   * 
   * @param {string} rawQrPayload
   * @returns {Object} { isValid: boolean, payload?: Object, error?: string }
   */
  verifyReceipt(rawQrPayload) {
    return verifyReceiptQrPayload(rawQrPayload, this.qrHmacSecret);
  }
}

module.exports = new ReceiptService();
