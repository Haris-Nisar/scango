const { db } = require('../config/firebase');
const logger = require('../config/logger');
const { SESSION_STATUS } = require('../constants/sessionStatus');
const receiptService = require('./receipt.service');

/**
 * Gate Guard Operations & Loss Prevention Service
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14.5 & docs/SECURITY_AND_ACCESS.md Section 13
 */
class GateService {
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

    // 1. Verify HMAC-SHA256 signature
    const verification = receiptService.verifyReceipt(rawQrPayload.trim());
    if (!verification.isValid) {
      logger.warn(`[GateService] Exit verification failed: ${verification.error || 'Invalid signature'}`);

      // Record security incident audit log
      await db.collection('audit_logs').add({
        log_id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        action: 'EXIT_REJECTED_INVALID_SIGNATURE',
        event_type: 'SECURITY_ALERT',
        performed_by: guardUid,
        user_role: guardRole,
        details: {
          error: verification.error,
          payload_preview: rawQrPayload.substring(0, 30),
        },
        timestamp: nowIso,
      });

      return {
        isValid: false,
        status: 'UNPAID',
        reason: verification.error || 'SIGNATURE_MISMATCH',
      };
    }

    const payload = verification.payload;
    const sessionId = payload.sessionId;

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

      await db.collection('audit_logs').add({
        log_id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        session_id: sessionId,
        action: 'EXIT_REPLAY_ATTEMPT_BLOCKED',
        event_type: 'SECURITY_ALERT',
        performed_by: guardUid,
        user_role: guardRole,
        details: {
          reason: 'Token already used / session cleared earlier',
          cleared_at: session.receipt?.redeemed_at || session.cleared_at,
        },
        timestamp: nowIso,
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

      await db.collection('audit_logs').add({
        log_id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        session_id: sessionId,
        action: 'EXIT_ATTEMPT_UNPAID_CART',
        event_type: 'SECURITY_ALERT',
        performed_by: guardUid,
        user_role: guardRole,
        details: {
          current_status: session.status,
          total_payable: session.total_amount,
        },
        timestamp: nowIso,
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

    await db.collection('audit_logs').add({
      log_id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      session_id: sessionId,
      action: 'EXIT_VERIFIED_PAID',
      event_type: 'GATE_EXIT_VERIFIED',
      performed_by: guardUid,
      user_role: guardRole,
      details: {
        receipt_no: payload.receiptNo,
        amount_settled: payload.paidAmount,
      },
      timestamp: nowIso,
    });

    return {
      isValid: true,
      status: 'PAID',
      session_id: sessionId,
      receipt_no: payload.receiptNo,
      session,
      payload,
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
    const sessionSnap = await sessionRef.get();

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

    const nowIso = new Date().toISOString();

    // Atomically transition status to EXIT_CLEARED and invalidate token
    await sessionRef.update({
      status: SESSION_STATUS.EXIT_CLEARED,
      cleared_at: nowIso,
      cleared_by: guardUid,
      'receipt.is_redeemed': true,
      'receipt.redeemed_at': nowIso,
      'receipt.redeemed_by': guardUid,
      updated_at: nowIso,
    });

    // Also update receipt archive record in /receipts collection
    if (session.receipt?.receipt_no) {
      try {
        await db.collection('receipts').doc(session.receipt.receipt_no).update({
          is_redeemed: true,
          redeemed_at: nowIso,
          redeemed_by: guardUid,
        });
      } catch (e) {
        logger.warn(`[GateService] Receipt archive redemption update deferred: ${e.message}`);
      }
    }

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
