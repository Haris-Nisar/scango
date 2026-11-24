const { db } = require('../config/firebase');
const logger = require('../config/logger');
const { SESSION_STATUS } = require('../constants/sessionStatus');
const { verifyCashOtp } = require('../utils/cryptoHelper');
const receiptService = require('./receipt.service');
const anomalyService = require('./anomaly.service');

/**
 * Cashier Operations Service
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14.4
 * and docs/SECURITY_AND_ACCESS.md Section 12
 */
class CashierService {
  constructor() {
    this.cashOtpSalt = process.env.CASH_OTP_SALT || 'scan_and_go_cash_otp_salt_2026';
  }

  /**
   * Looks up a shopping session for cashier verification (SG-038)
   * Supports:
   * 1. Direct session ID (SE-XXXXXX-AU)
   * 2. Cashier reference format (XXXXXX-SE)
   * 3. 6-digit numeric portion (XXXXXX)
   * 4. Receipt number
   * 
   * @param {string} query - Identifier or search query entered by cashier
   * @returns {Promise<Object>} Found session details
   */
  async lookupSession(query) {
    if (!query) {
      const err = new Error('Session ID or search query is required');
      err.code = 'VALIDATION_FAILED';
      err.statusCode = 400;
      throw err;
    }

    const cleanQuery = String(query).trim();

    // 1. Direct match on shopping_sessions doc ID
    let doc = await db.collection('shopping_sessions').doc(cleanQuery).get();
    if (doc.exists) {
      return doc.data();
    }

    // 2. Format normalizations
    // If format is XXXXXX-SE -> SE-XXXXXX-AU
    if (/^[A-Za-z0-9]+-SE$/i.test(cleanQuery)) {
      const prefix = cleanQuery.split('-')[0];
      const normalizedId = `SE-${prefix}-AU`;
      doc = await db.collection('shopping_sessions').doc(normalizedId).get();
      if (doc.exists) {
        return doc.data();
      }
    }

    // If format is 6 digits -> SE-XXXXXX-AU
    if (/^\d{6}$/.test(cleanQuery)) {
      const normalizedId = `SE-${cleanQuery}-AU`;
      doc = await db.collection('shopping_sessions').doc(normalizedId).get();
      if (doc.exists) {
        return doc.data();
      }
    }

    // 3. Search by receipt_no
    const receiptQuery = await db.collection('shopping_sessions')
      .where('receipt.receipt_no', '==', cleanQuery)
      .limit(1)
      .get();
    if (!receiptQuery.empty) {
      return receiptQuery.docs[0].data();
    }

    // 4. Exact field search by session_id
    const snapshot = await db.collection('shopping_sessions')
      .where('session_id', '==', cleanQuery)
      .limit(1)
      .get();
    if (!snapshot.empty) {
      return snapshot.docs[0].data();
    }

    const err = new Error(`No shopping session found matching "${cleanQuery}"`);
    err.code = 'SESSION_NOT_FOUND';
    err.statusCode = 404;
    throw err;
  }

  /**
   * Verifies Cash OTP submitted at cashier counter and confirms settlement
   * Transitions session status to PAID and logs immutable audit entry
   * 
   * @param {Object} params
   * @param {string} params.sessionId
   * @param {string} params.otpCode
   * @param {number} [params.cashReceived]
   * @param {string} params.cashierUid
   * @param {string} [params.cashierRole='CASHIER']
   * @returns {Promise<Object>} Verification and payment confirmation details
   */
  async verifyPayment({ sessionId, otpCode, cashReceived, cashierUid, cashierRole = 'CASHIER' }) {
    // 1. Validate mandatory parameters
    if (!sessionId || !otpCode) {
      const err = new Error('session_id and otp_code are required');
      err.code = 'VALIDATION_FAILED';
      err.statusCode = 400;
      throw err;
    }

    if (cashReceived !== undefined && cashReceived !== null) {
      const parsedCash = Number(cashReceived);
      if (isNaN(parsedCash) || parsedCash < 0) {
        const err = new Error('cash_received must be a non-negative number');
        err.code = 'INVALID_CASH_AMOUNT';
        err.statusCode = 400;
        throw err;
      }
    }

    // 2. Fetch session from Firestore
    const sessionRef = db.collection('shopping_sessions').doc(sessionId);
    const sessionSnap = await sessionRef.get();

    if (!sessionSnap.exists) {
      const err = new Error(`Shopping session [${sessionId}] not found`);
      err.code = 'SESSION_NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }

    const session = sessionSnap.data();

    // 3. Enforce session state transitions
    if (session.status === SESSION_STATUS.PAID || session.payment_status === 'PAID') {
      const err = new Error(`Session [${sessionId}] is already marked PAID`);
      err.code = 'SESSION_ALREADY_PAID';
      err.statusCode = 400;
      throw err;
    }

    if (session.status === SESSION_STATUS.EXIT_CLEARED) {
      const err = new Error(`Session [${sessionId}] has already cleared the exit gate`);
      err.code = 'SESSION_ALREADY_CLEARED';
      err.statusCode = 400;
      throw err;
    }

    if (session.status === SESSION_STATUS.CANCELLED || session.status === SESSION_STATUS.ABANDONED) {
      const err = new Error(`Session [${sessionId}] has been cancelled or abandoned`);
      err.code = 'SESSION_CANCELLED';
      err.statusCode = 400;
      throw err;
    }

    if (session.status !== SESSION_STATUS.PENDING_PAYMENT || !session.is_locked) {
      const err = new Error('Session is not pending payment or cart is not frozen (BR-03)');
      err.code = 'SESSION_NOT_PAYABLE';
      err.statusCode = 400;
      throw err;
    }

    // 4. Validate presence of active Cash OTP object
    if (!session.cash_otp || !session.cash_otp.otp_hash) {
      const err = new Error(`No active Cash OTP found for session [${sessionId}]. Customer must request Cash OTP first.`);
      err.code = 'NO_ACTIVE_CASH_OTP';
      err.statusCode = 400;
      throw err;
    }

    const cashOtp = session.cash_otp;

    // 5. Check if OTP has already been redeemed
    if (cashOtp.is_redeemed) {
      const err = new Error(`Cash OTP for session [${sessionId}] has already been redeemed and settled.`);
      err.code = 'OTP_ALREADY_REDEEMED';
      err.statusCode = 400;
      throw err;
    }

    // 6. Check attempt limits / brute-force lockout (< 3 attempts permitted)
    if (cashOtp.is_locked || (cashOtp.attempts && cashOtp.attempts >= 3)) {
      await db.collection('audit_logs').add({
        log_id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        session_id: sessionId,
        action: 'OTP_BRUTE_FORCE_BLOCKED',
        event_type: 'OTP_BRUTE_FORCE',
        performed_by: cashierUid,
        user_role: cashierRole,
        details: {
          attempts: cashOtp.attempts || 3,
          max_attempts: cashOtp.max_attempts || 3,
          reason: 'Verification attempted on locked OTP code',
        },
        timestamp: new Date().toISOString(),
      });

      const err = new Error('Maximum OTP verification attempts exceeded. Code is locked for security.');
      err.code = 'OTP_LOCKED_MAX_ATTEMPTS_EXCEEDED';
      err.statusCode = 403;
      throw err;
    }

    // 7. Check OTP expiration (10-minute TTL)
    const nowMs = Date.now();
    const expiresAtMs = new Date(cashOtp.expires_at).getTime();
    if (nowMs > expiresAtMs) {
      const err = new Error('Cash OTP has expired. Please ask customer to generate a new code.');
      err.code = 'OTP_EXPIRED';
      err.statusCode = 400;
      throw err;
    }

    // 8. Validate physical cash received against payable total
    const payableTotal = Number(session.total_amount || 0);
    const actualCashReceived = (cashReceived !== undefined && cashReceived !== null)
      ? Number(cashReceived)
      : payableTotal;

    if (actualCashReceived < payableTotal) {
      const err = new Error(`Cash received (PKR ${actualCashReceived}) is less than total payable amount (PKR ${payableTotal})`);
      err.code = 'INSUFFICIENT_CASH_AMOUNT';
      err.statusCode = 400;
      err.details = {
        total_payable: payableTotal,
        cash_received: actualCashReceived,
        shortage: payableTotal - actualCashReceived,
      };
      throw err;
    }

    // 9. Verify submitted OTP code against stored salted SHA-256 hash
    const cleanOtp = String(otpCode).trim();
    const isValid = verifyCashOtp(cleanOtp, this.cashOtpSalt, cashOtp.otp_hash);

    if (!isValid) {
      const newAttempts = (cashOtp.attempts || 0) + 1;
      const isLocked = newAttempts >= 3;
      const nowIso = new Date().toISOString();

      const updatedCashOtp = {
        ...cashOtp,
        attempts: newAttempts,
        is_locked: isLocked,
      };

      await sessionRef.update({
        cash_otp: updatedCashOtp,
        'cash_otp.attempts': newAttempts,
        'cash_otp.is_locked': isLocked,
        updated_at: nowIso,
      });

      if (isLocked) {
        logger.warn(`[CashierService] Brute-force lockout triggered for session [${sessionId}] after 3 failed OTP attempts.`);
        await anomalyService.recordOtpBruteForce({
          sessionId,
          cashierUid,
          attemptsCount: newAttempts,
        });

        // Also record legacy direct audit log entry for backwards compatibility
        await db.collection('audit_logs').add({
          event_type: 'OTP_BRUTE_FORCE',
          action: 'OTP_BRUTE_FORCE_LOCKOUT',
          session_id: sessionId,
          performed_by: cashierUid,
          user_role: cashierRole,
          details: {
            attempts: newAttempts,
            max_attempts: 3,
            reason: '3 consecutive failed OTP entries',
          },
          timestamp: nowIso,
          created_at: nowIso,
        });

        const err = new Error('Maximum OTP verification attempts (3) exceeded. This OTP is now locked for security.');
        err.code = 'OTP_LOCKED_MAX_ATTEMPTS_EXCEEDED';
        err.statusCode = 403;
        throw err;
      } else {
        const remaining = 3 - newAttempts;
        logger.warn(`[CashierService] Invalid OTP entered for session [${sessionId}]. Remaining attempts: ${remaining}`);
        const err = new Error(`Invalid Cash OTP code. Remaining attempts: ${remaining}`);
        err.code = 'INVALID_OTP_CODE';
        err.statusCode = 400;
        err.details = {
          remaining_attempts: remaining,
        };
        throw err;
      }
    }

    // 10. Valid OTP: Atomically transition session status to PAID and settle
    const nowIso = new Date().toISOString();
    const changeReturned = Math.max(0, Math.round((actualCashReceived - payableTotal) * 100) / 100);
    const updatedCashOtp = {
      ...cashOtp,
      is_redeemed: true,
      redeemed_at: nowIso,
      verified_by: cashierUid,
    };

    await sessionRef.update({
      status: SESSION_STATUS.PAID,
      payment_status: 'PAID',
      payment_method: 'CASH',
      paid_at: nowIso,
      amount_settled: payableTotal,
      cash_received: actualCashReceived,
      change_returned: changeReturned,
      cashier_uid: cashierUid,
      verified_by: cashierUid,
      cash_otp: updatedCashOtp,
      updated_at: nowIso,
    });

    // Record audit log
    await db.collection('audit_logs').add({
      log_id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      session_id: sessionId,
      action: 'CASH_PAYMENT_VERIFIED',
      event_type: 'CASH_PAYMENT_VERIFIED',
      performed_by: cashierUid,
      user_role: cashierRole,
      details: {
        amount_settled: payableTotal,
        cash_received: actualCashReceived,
        change_returned: changeReturned,
        cashier_uid: cashierUid,
      },
      timestamp: nowIso,
    });

    logger.info(`[CashierService] Cash payment verified and settled for session [${sessionId}] by cashier [${cashierUid}]. Status: PAID.`);

    // Auto-generate cryptographic QR receipt immediately upon payment confirmation (EPIC-12: SG-036)
    let receiptData = null;
    try {
      receiptData = await receiptService.generateReceipt(sessionId);
    } catch (receiptErr) {
      logger.warn(`[CashierService] Receipt auto-generation deferred: ${receiptErr.message}`);
    }

    return {
      session_id: sessionId,
      status: SESSION_STATUS.PAID,
      amount_settled: payableTotal,
      cash_received: actualCashReceived,
      change_returned: changeReturned,
      verified_by: cashierUid,
      paid_at: nowIso,
      receipt: receiptData,
    };
  }
}

module.exports = new CashierService();
