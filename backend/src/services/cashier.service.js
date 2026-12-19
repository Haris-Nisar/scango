const cache = require('../utils/readCache');
const { db } = require('../config/firebase');
const { readStockDecrements, applyStockDecrements } = require('../utils/stock');
const logger = require('../config/logger');
const { getSecret } = require('../config/secrets');
const { SESSION_STATUS } = require('../constants/sessionStatus');
const { verifyCashOtp, generateTxnRef } = require('../utils/cryptoHelper');
const receiptService = require('./receipt.service');
const anomalyService = require('./anomaly.service');
const { storeDayStartIso } = require('../utils/storeDay');

/**
 * Cashier Operations Service
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14.4
 * and docs/SECURITY_AND_ACCESS.md Section 12
 */
class CashierService {
  // Resolved from env on each use; 503 SECRET_NOT_CONFIGURED if missing outside tests.
  get cashOtpSalt() { return getSecret('CASH_OTP_SALT'); }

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

    const input = String(query).trim();
    const cleanQuery = /^[a-z]{6}$/i.test(input) ? input.toUpperCase() : input;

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
   * Places a session on hold when the cashier finds a discrepancy (SDD cashier activity
   * "hold the session"). A held session cannot be settled until the hold is released.
   */
  async flagSession({ sessionId, reason, cashierUid, cashierRole = 'CASHIER' }) {
    const note = typeof reason === 'string' ? reason.trim() : '';
    if (!sessionId || note.length < 3 || note.length > 200) {
      throw Object.assign(new Error('session_id and a reason of 3-200 characters are required'),
        { code: 'VALIDATION_FAILED', statusCode: 400 });
    }
    return this._setHold({ sessionId, held: true, reason: note, cashierUid, cashierRole });
  }

  async releaseHold({ sessionId, cashierUid, cashierRole = 'CASHIER' }) {
    if (!sessionId) {
      throw Object.assign(new Error('session_id is required'), { code: 'VALIDATION_FAILED', statusCode: 400 });
    }
    return this._setHold({ sessionId, held: false, reason: null, cashierUid, cashierRole });
  }

  async _setHold({ sessionId, held, reason, cashierUid, cashierRole }) {
    const found = await this.lookupSession(sessionId);
    const ref = db.collection('shopping_sessions').doc(found.session_id || sessionId);
    const nowIso = new Date().toISOString();
    await db.runTransaction(async tx => {
      const session = (await tx.get(ref)).data();
      if (!session) {
        throw Object.assign(new Error(`Shopping session [${sessionId}] not found`), { code: 'SESSION_NOT_FOUND', statusCode: 404 });
      }
      if (session.status === SESSION_STATUS.PAID || session.status === SESSION_STATUS.EXIT_CLEARED ||
          session.status === SESSION_STATUS.CANCELLED || session.status === SESSION_STATUS.ABANDONED) {
        throw Object.assign(new Error(`Session is already ${session.status}; it can no longer be held.`),
          { code: 'SESSION_NOT_HOLDABLE', statusCode: 400 });
      }
      tx.update(ref, {
        hold: held
          ? { is_held: true, reason, held_by: cashierUid, held_at: nowIso }
          : { is_held: false, released_by: cashierUid, released_at: nowIso },
        updated_at: nowIso,
      });
      tx.set(db.collection('audit_logs').doc(), {
        session_id: ref.id,
        action: held ? 'SESSION_FLAGGED' : 'SESSION_HOLD_RELEASED',
        event_type: held ? 'SESSION_FLAGGED' : 'SESSION_HOLD_RELEASED',
        performed_by: cashierUid,
        user_role: cashierRole,
        details: { reason },
        timestamp: nowIso,
      });
    });
    return { session_id: ref.id, is_held: held, reason, updated_at: nowIso };
  }

  /**
   * Today's counter payments settled by this cashier (SDD "Verified Payments" daily log).
   */
  async verifiedPaymentsToday({ cashierUid, now = new Date() }) {
    const since = storeDayStartIso(now);
    const snap = await db.collection('transactions').where('completed_at', '>=', since)
      .orderBy('completed_at', 'desc').get();
    const payments = snap.docs.map(d => d.data())
      .filter(t => t.cashier_uid === cashierUid && t.status === 'COMPLETED' && t.completed_at >= since)
      .map(t => ({
        transaction_id: t.transaction_id, session_id: t.session_id, method: t.payment_method,
        amount: t.amount, cash_received: t.cash_received ?? null, change_returned: t.change_returned ?? 0,
        completed_at: t.completed_at,
      }));
    const sum = method => payments.filter(p => p.method === method).reduce((a, p) => a + p.amount, 0);
    return {
      day_start: since,
      count: payments.length,
      cash_total: Math.round(sum('CASH') * 100) / 100,
      card_total: Math.round(sum('CARD') * 100) / 100,
      payments,
    };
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
  async verifyPayment({ sessionId, otpCode, cashReceived, paymentMethod, cashierUid, cashierRole = 'CASHIER' }) {
    // 1. Validate mandatory parameters
    if (!sessionId) {
      const err = new Error('session_id is required');
      err.code = 'VALIDATION_FAILED';
      err.statusCode = 400;
      throw err;
    }

    if (cashReceived !== undefined && cashReceived !== null) {
      const parsedCash = Number(cashReceived);
      if (!Number.isFinite(parsedCash) || parsedCash < 0) {
        const err = new Error('cash_received must be a non-negative number');
        err.code = 'INVALID_CASH_AMOUNT';
        err.statusCode = 400;
        throw err;
      }
    }

    const legacyOtp = paymentMethod === undefined && Boolean(otpCode);
    if (!legacyOtp && !['CASH', 'PHYSICAL_CARD'].includes(paymentMethod)) {
      throw Object.assign(new Error('Select cash or physical card.'), { code: 'VALIDATION_FAILED', statusCode: 400 });
    }
    if (!legacyOtp && paymentMethod === 'CASH' && (cashReceived == null || cashReceived === '')) {
      throw Object.assign(new Error('Enter the cash received.'), { code: 'INVALID_CASH_AMOUNT', statusCode: 400 });
    }
    let committedStock;
    const result = await db.runTransaction(async tx => {
      committedStock = null;
      // 2. Fetch session from Firestore
      let sessionRef = db.collection('shopping_sessions').doc(sessionId);
      let sessionSnap = await tx.get(sessionRef);

      if (!sessionSnap.exists) {
        const clean = String(sessionId).replace(/^SE-|-AU$/gi, '').trim();
        const altSnap = await tx.get(db.collection('shopping_sessions').doc(clean));
        if (altSnap.exists) {
          sessionRef = db.collection('shopping_sessions').doc(clean);
          sessionSnap = altSnap;
        } else {
          const altSnap2 = await tx.get(db.collection('shopping_sessions').doc(`SE-${clean}-AU`));
          if (altSnap2.exists) {
            sessionRef = db.collection('shopping_sessions').doc(`SE-${clean}-AU`);
            sessionSnap = altSnap2;
          }
        }
      }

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

      if (session.hold?.is_held === true) {
        const err = new Error(`Session [${sessionId}] is on hold: ${session.hold.reason || 'cashier flagged a discrepancy'}. Release the hold before taking payment.`);
        err.code = 'SESSION_ON_HOLD';
        err.statusCode = 409;
        throw err;
      }

      // Allow payment if status is PENDING_PAYMENT or ACTIVE (BR-03)
      if (session.status !== SESSION_STATUS.PENDING_PAYMENT || session.is_locked !== true) {
        const err = new Error('Session is not pending payment or cart is not frozen (BR-03)');
        err.code = 'SESSION_NOT_PAYABLE';
        err.statusCode = 400;
        throw err;
      }

      sessionId = sessionRef.id;
      // A wallet payment the customer started but never finished must not block
      // cash / card settlement at the counter. Read the pending wallet transaction
      // here (all reads before writes); it is marked CANCELLED on settlement below,
      // so a late gateway callback for it is rejected as PAYMENT_STATE_CONFLICT.
      let supersededTxnRef = null;
      if (session.payment_status === 'INITIATED' && session.transaction_id) {
        const txnRef = db.collection('transactions').doc(session.transaction_id);
        const txnSnap = await tx.get(txnRef);
        const txnStatus = txnSnap.exists ? txnSnap.data().status : null;
        if (txnStatus === 'COMPLETED') {
          throw Object.assign(new Error('The wallet payment for this session has already completed.'), { code: 'PAYMENT_IN_PROGRESS', statusCode: 409 });
        }
        if (txnStatus === 'INITIATED') supersededTxnRef = txnRef;
      }
      // Read product stock and cashier profile (all reads before writes).
      const stockPlan = await readStockDecrements(tx, session.items);
      const cashierSnap = cashierUid ? await tx.get(db.collection('users').doc(cashierUid)) : null;
      const cashierDoc = cashierSnap && cashierSnap.exists ? cashierSnap.data() : null;
      const cashierName = cashierDoc?.full_name || cashierDoc?.name || cashierDoc?.email || null;
      const counterNumber = cashierDoc?.counter_number || cashierDoc?.assigned_counter || 'Counter 01';
      if (legacyOtp) {
        const otp = session.cash_otp;
        if (!otp?.otp_hash || otp.is_redeemed) {
          throw Object.assign(new Error('Request a new cash code'), { code: 'NO_ACTIVE_CASH_OTP', statusCode: 400 });
        }
        const lockedError = { code: 'OTP_LOCKED_MAX_ATTEMPTS_EXCEEDED', statusCode: 403 };
        if (otp.is_locked) throw Object.assign(new Error('Cash code locked'), lockedError);
        if (!(Date.parse(otp.expires_at) > Date.now())) {
          throw Object.assign(new Error('Cash code expired'), { code: 'OTP_EXPIRED', statusCode: 400 });
        }
        if (!verifyCashOtp(String(otpCode).trim(), this.cashOtpSalt, otp.otp_hash)) {
          const attempts = (otp.attempts || 0) + 1;
          const locked = attempts >= 3;
          tx.update(sessionRef, { 'cash_otp.attempts': attempts, 'cash_otp.is_locked': locked });
          if (locked) {
            tx.set(db.collection('audit_logs').doc(), {
              session_id: sessionId, event_type: 'OTP_BRUTE_FORCE', performed_by: cashierUid,
              timestamp: new Date().toISOString(),
            });
          }
          return { attempts, locked, error: Object.assign(new Error('Invalid cash code'), locked ? lockedError : {
            code: 'INVALID_OTP_CODE', statusCode: 400, details: { remaining_attempts: 3 - attempts },
          }) };
        }

      }

      // 8. Validate physical cash received against payable total
      const payableTotal = Number(session.total_amount || 0);
      const actualCashReceived = paymentMethod === 'PHYSICAL_CARD' ? payableTotal : (cashReceived !== undefined && cashReceived !== null)
        ? Number(cashReceived)
        : payableTotal;

      if (actualCashReceived < payableTotal) {
        const err = new Error(`Cash received (PKR ${actualCashReceived}) is less than total payable amount (PKR ${payableTotal})`);
        err.code = 'INSUFFICIENT_CASH_AMOUNT';
        err.statusCode = 400;
        err.details = {
          total_payable: payableTotal,
          cash_received: paymentMethod === 'PHYSICAL_CARD' ? null : actualCashReceived,
          shortage: payableTotal - actualCashReceived,
        };
        throw err;
      }

      // 10. Valid OTP: Atomically transition session status to PAID and settle
      const nowIso = new Date().toISOString();
      const changeReturned = Math.max(0, Math.round((actualCashReceived - payableTotal) * 100) / 100);
      const existingOtp = typeof session.cash_otp === 'object' ? session.cash_otp : {};
      const updatedCashOtp = {
        ...existingOtp,
        is_redeemed: true,
        redeemed_at: nowIso,
        verified_by: cashierUid,
      };

      committedStock = stockPlan;
      applyStockDecrements(tx, stockPlan, nowIso);
      // Record the counter payment in /transactions, like wallet payments.
      const counterMethod = paymentMethod === 'PHYSICAL_CARD' ? 'CARD' : 'CASH';
      const counterTxnId = generateTxnRef(counterMethod === 'CARD' ? 'CD' : 'CS');
      tx.set(db.collection('transactions').doc(counterTxnId), {
        transaction_id: counterTxnId,
        session_id: sessionId,
        customer_uid: session.customer_uid || null,
        cashier_uid: cashierUid,
        gateway: counterMethod,
        payment_method: counterMethod,
        amount: payableTotal,
        currency: session.currency || 'PKR',
        cash_received: counterMethod === 'CARD' ? null : actualCashReceived,
        change_returned: changeReturned,
        status: 'COMPLETED',
        created_at: nowIso,
        updated_at: nowIso,
        completed_at: nowIso,
      });

      tx.update(sessionRef, {
        status: SESSION_STATUS.PAID,
        payment_status: 'PAID',
        payment_method: paymentMethod || 'CASH',
        paid_at: nowIso,
        total_amount: payableTotal,
        amount_settled: payableTotal,
        cash_received: paymentMethod === 'PHYSICAL_CARD' ? null : actualCashReceived,
        change_returned: changeReturned,
        cashier_uid: cashierUid,
        ...(cashierName ? { cashier_name: cashierName } : {}),
        counter_number: counterNumber,
        verified_by: cashierUid,
        transaction_id: counterTxnId,
        ...(supersededTxnRef ? { superseded_transaction_id: supersededTxnRef.id } : {}),
        ...(session.cash_otp ? { cash_otp: updatedCashOtp } : {}),
        updated_at: nowIso,
      });

      if (supersededTxnRef) {
        tx.update(supersededTxnRef, {
          status: 'CANCELLED',
          cancel_reason: 'SUPERSEDED_BY_COUNTER_PAYMENT',
          superseded_by: paymentMethod || 'CASH',
          cancelled_by: cashierUid,
          cancelled_at: nowIso,
          updated_at: nowIso,
        });
        tx.set(db.collection('audit_logs').doc(), {
          session_id: sessionId,
          action: 'WALLET_PAYMENT_SUPERSEDED',
          event_type: 'WALLET_PAYMENT_SUPERSEDED',
          performed_by: cashierUid,
          user_role: cashierRole,
          details: { transaction_id: supersededTxnRef.id, superseded_by: paymentMethod || 'CASH' },
          timestamp: nowIso,
        });
      }

      // Record audit log
      tx.set(db.collection('audit_logs').doc(), {
        log_id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        session_id: sessionId,
        action: paymentMethod === 'PHYSICAL_CARD' ? 'CARD_PAYMENT_VERIFIED' : 'CASH_PAYMENT_VERIFIED',
        event_type: paymentMethod === 'PHYSICAL_CARD' ? 'CARD_PAYMENT_VERIFIED' : 'CASH_PAYMENT_VERIFIED',
        performed_by: cashierUid,
        user_role: cashierRole,
        details: {
          amount_settled: payableTotal,
          cash_received: paymentMethod === 'PHYSICAL_CARD' ? null : actualCashReceived,
          change_returned: changeReturned,
          cashier_uid: cashierUid,
        },
        timestamp: nowIso,
      });

      return { payableTotal, actualCashReceived, changeReturned, nowIso, counterTxnId };
    });
    if (result.error) {
      if (result.locked) await anomalyService.recordOtpBruteForce({ sessionId, cashierUid, attemptsCount: result.attempts });
      throw result.error;
    }
    const { payableTotal, actualCashReceived, changeReturned, nowIso, counterTxnId } = result;
    cache.settled(committedStock);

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
      cash_received: paymentMethod === 'PHYSICAL_CARD' ? null : actualCashReceived,
      change_returned: changeReturned,
      verified_by: cashierUid,
      paid_at: nowIso,
      transaction_id: counterTxnId,
      receipt: receiptData,
    };
  }
}

module.exports = new CashierService();
