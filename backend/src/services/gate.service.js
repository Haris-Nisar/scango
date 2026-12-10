const { db } = require('../config/firebase');
const logger = require('../config/logger');
const { SESSION_STATUS } = require('../constants/sessionStatus');
const receiptService = require('./receipt.service');
const anomalyService = require('./anomaly.service');

/**
 * Gate Guard Operations & Loss Prevention Service
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14.5 & docs/SECURITY_AND_ACCESS.md Section 13
 */
class GateService {
  async recentSessions() {
    const snapshot = await db.collection('shopping_sessions').orderBy('start_time', 'desc').limit(50).get();
    return snapshot.docs.map(doc => {
      const s = doc.data();
      return {
        session_id: s.session_id || doc.id, status: s.status,
        payment_method: s.payment_method || '', total_amount: s.total_amount,
        tax_amount: s.tax_amount ?? s.tax ?? 0,
        start_time: s.start_time, paid_at: s.paid_at || null, cleared_at: s.cleared_at || null,
        items: (s.items || []).map(item => ({
          name: item.name, quantity: item.quantity, total_price: item.line_total ?? item.total_price,
          tax_rate: item.tax_rate ?? 0,
        })),
      };
    });
  }

  /**
   * Verifies customer exit QR receipt payload
   * 
   * @param {Object} params
   * @param {string} params.rawQrPayload - Cryptographic JWS signed QR string
   * @param {string} params.guardUid - Officer UID performing verification
   * @param {string} [params.guardRole='GATE_GUARD']
   * @returns {Promise<Object>} Verification outcome & session data
   */
  async verifyReceipt({ rawQrPayload, guardUid, guardRole = 'GATE_GUARD' }) {
    if (!rawQrPayload || typeof rawQrPayload !== 'string') {
      const err = new Error('raw_qr_payload string is required');
      err.code = 'VALIDATION_FAILED';
      err.statusCode = 400;
      throw err;
    }

    const nowIso = new Date().toISOString();

    const cleanPayload = rawQrPayload.trim();
    let sessionId = null;

    // 1. Try HMAC-SHA256 signature verification if payload has JWS dots
    if (cleanPayload.includes('.')) {
      const verification = receiptService.verifyReceipt(cleanPayload);
      if (verification.isValid && verification.payload) {
        sessionId = verification.payload.sessionId;
      }
    }

    if (!sessionId) {
      return {
        isValid: false,
        status: 'UNPAID',
        reason: 'INVALID_QR_PAYLOAD',
      };
    }

    // 2. Query session document in Firestore
    const sessionRef = db.collection('shopping_sessions').doc(sessionId);
    const sessionSnap = await sessionRef.get();

    if (!sessionSnap.exists) {
      logger.warn(`[GateService] Exit verification session not found: ${sessionId}`);
      return {
        isValid: false,
        status: 'UNPAID',
        reason: 'SESSION_NOT_FOUND',
      };
    }

    const session = sessionSnap.data();

    // 3. Replay Protection: Check if already cleared or redeemed
    const isRedeemed = session.receipt?.is_redeemed === true;
    const isAlreadyCleared = session.status === SESSION_STATUS.EXIT_CLEARED;

    if (isRedeemed || isAlreadyCleared) {
      logger.warn(`[GateService] Replay attempt on redeemed receipt for session [${sessionId}]`);

      await anomalyService.recordReplayExitAttempt({
        sessionId,
        receiptNo: session.receipt?.receipt_no || sessionId,
        redeemedAt: session.receipt?.redeemed_at || session.cleared_at,
        redeemedBy: session.receipt?.redeemed_by || session.cleared_by,
        actorUid: guardUid,
      });

      return {
        isValid: false,
        status: 'ALREADY_REDEEMED',
        reason: 'RECEIPT_ALREADY_REDEEMED',
        session_id: sessionId,
        session,
      };
    }

    // 4. Validate payment status
    if (session.status !== SESSION_STATUS.PAID && session.payment_status !== 'PAID') {
      logger.warn(`[GateService] Exit attempted with UNPAID session [${sessionId}]`);

      await anomalyService.recordUnpaidExitAttempt({
        sessionId,
        actorUid: session.customer_uid,
        totalAmount: session.total_amount,
      });

      return {
        isValid: false,
        status: 'UNPAID',
        reason: 'SESSION_NOT_PAID',
        session_id: sessionId,
        session,
      };
    }

    // 5. Valid & Paid Exit Receipt verified
    logger.info(`[GateService] Exit QR verified for session [${sessionId}] by guard [${guardUid}]. Status: PAID.`);

    const effectiveReceiptNo = session.receipt?.receipt_no || `${sessionId.replace(/^SE-|-AU$/g, '')}-SE`;
    const effectiveAmount = session.amount_settled || session.total_amount || 0;

    await db.collection('audit_logs').add({
      log_id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      session_id: sessionId,
      action: 'EXIT_VERIFIED_PAID',
      event_type: 'GATE_EXIT_VERIFIED',
      performed_by: guardUid,
      user_role: guardRole,
      details: {
        receipt_no: effectiveReceiptNo,
        amount_settled: effectiveAmount,
      },
      timestamp: nowIso,
    });

    return {
      isValid: true,
      status: 'PAID',
      session_id: sessionId,
      receipt_no: effectiveReceiptNo,
      session,
    };
  }

  /**
   * Clears customer exit at store turnstile and burns single-use QR token permanently (SG-044)
   * 
   * @param {Object} params
   * @param {string} params.sessionId
   * @param {string} params.guardUid
   * @param {string} [params.guardRole='GATE_GUARD']
   * @returns {Promise<Object>}
   */
  async clearExit({ sessionId, guardUid, guardRole = 'GATE_GUARD' }) {
    if (!sessionId) {
      const err = new Error('session_id is required');
      err.code = 'VALIDATION_FAILED';
      err.statusCode = 400;
      throw err;
    }

    const sessionRef = db.collection('shopping_sessions').doc(sessionId);
    const nowIso = new Date().toISOString();
    const session = await db.runTransaction(async tx => {
      const sessionSnap = await tx.get(sessionRef);

      if (!sessionSnap.exists) {
        const err = new Error(`Shopping session [${sessionId}] not found`);
        err.code = 'SESSION_NOT_FOUND';
        err.statusCode = 404;
        throw err;
      }

      const session = sessionSnap.data();

      if (session.status === SESSION_STATUS.EXIT_CLEARED || session.receipt?.is_redeemed) {
        const err = new Error(`Session [${sessionId}] has already been cleared through exit turnstile.`);
        err.code = 'EXIT_ALREADY_CLEARED';
        err.statusCode = 400;
        throw err;
      }

      if (session.status !== SESSION_STATUS.PAID && session.payment_status !== 'PAID') {
        const err = new Error(`Cannot clear exit: Shopping session [${sessionId}] has not been settled/paid.`);
        err.code = 'SESSION_NOT_PAID';
        err.statusCode = 400;
        throw err;
      }



      // Atomically transition status to EXIT_CLEARED and invalidate token
      tx.update(sessionRef, {
        status: SESSION_STATUS.EXIT_CLEARED,
        cleared_at: nowIso,
        cleared_by: guardUid,
        'receipt.is_redeemed': true,
        'receipt.redeemed_at': nowIso,
        'receipt.redeemed_by': guardUid,
        updated_at: nowIso,
      });

      if (session.receipt?.receipt_no) {
        tx.set(db.collection('receipts').doc(session.receipt.receipt_no), {
          is_redeemed: true, redeemed_at: nowIso, redeemed_by: guardUid,
        }, { merge: true });
      }
      return session;
    });

    // Write audit log
    await db.collection('audit_logs').add({
      log_id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      session_id: sessionId,
      action: 'GATE_EXIT_CLEARED',
      event_type: 'GATE_EXIT_CLEARED',
      performed_by: guardUid,
      user_role: guardRole,
      details: {
        receipt_no: session.receipt?.receipt_no,
        amount_settled: session.total_amount,
      },
      timestamp: nowIso,
    });

    logger.info(`[GateService] Customer exit cleared for session [${sessionId}] by officer [${guardUid}].`);

    const exitGreeting = 'Thank you for shopping at Happy Mart! Have a wonderful day.';

    return {
      session_id: sessionId,
      status: SESSION_STATUS.EXIT_CLEARED,
      cleared_at: nowIso,
      cleared_by: guardUid,
      receipt_no: session.receipt?.receipt_no || null,
      customer_name: session.customer_name || 'Customer',
      exit_greeting: exitGreeting,
      is_redeemed: true,
    };
  }
}

module.exports = new GateService();
