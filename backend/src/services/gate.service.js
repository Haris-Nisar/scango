const cache = require('../utils/readCache');
const { db } = require('../config/firebase');
const dashboardSnapshot = require('../utils/dashboardSnapshot');
const logger = require('../config/logger');
const { SESSION_STATUS } = require('../constants/sessionStatus');
const receiptService = require('./receipt.service');
const anomalyService = require('./anomaly.service');
const { storeDayStartIso } = require('../utils/storeDay');

/**
 * Gate Guard Operations & Loss Prevention Service
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14.5 & docs/SECURITY_AND_ACCESS.md Section 13
 */
const DEFAULT_STORE_ID = 'store_isb_f7';

class GateService {
  async recentSessions({ arrivalsOnly = false } = {}) {
    const sessions = db.collection('shopping_sessions');
    const [recent, arrivals] = await Promise.all([
      arrivalsOnly ? { docs: [] } :
        cache.read('recent', () => sessions.orderBy('start_time', 'desc').limit(50).get()),
      dashboardSnapshot('arrivals', sessions.where('gate_status', '==', 'AT_GATE')),
    ]);
    // Never reopen an old AT_GATE flag from the five-minute history cache.
    const byId = new Map(recent.docs.filter(doc => doc.data().gate_status !== 'AT_GATE')
      .map(doc => [doc.id, doc]));
    for (const doc of arrivals.docs) {
      if (doc.data().status === SESSION_STATUS.PAID) byId.set(doc.id, doc);
    }
    return Array.from(byId.values(), doc => {
      const s = doc.data();
      return {
        session_id: s.session_id || doc.id, status: s.status,
        customer_name: s.customer_name || 'Customer',
        payment_method: s.payment_method || '',
        subtotal: s.subtotal ?? s.total_amount ?? 0,
        total_amount: s.total_amount,
        tax_amount: s.tax_amount ?? s.tax ?? 0,
        receipt_no: s.receipt?.receipt_no || s.receipt_id || null,
        gate_id: s.gate_id || null,
        gate_status: s.gate_status || null,
        gate_checked_in_at: s.gate_checked_in_at || null,
        start_time: s.start_time, paid_at: s.paid_at || null, cleared_at: s.cleared_at || null,
        items: (s.items || []).map(item => ({
          barcode: item.barcode || '',
          name: item.name, quantity: item.quantity,
          unit_price: item.unit_price ?? item.price ?? 0,
          total_price: item.line_total ?? item.total_price,
          tax_rate: item.tax_rate ?? 0,
        })),
      };
    });
  }

  /**
   * Server-side gate dashboard figures over ALL of today's sessions for a store
   * (not just the latest 50 the guard list shows).
   * - active_count: sessions currently ACTIVE (shopping)
   * - unpaid_count: sessions currently PENDING_PAYMENT
   * - completed_today: sessions cleared at the exit gate since local midnight
   * - avg_exit_seconds: mean paid_at -> cleared_at over today's cleared sessions
   * "Today" starts at store-local midnight (STORE_UTC_OFFSET_MINUTES, default +300 = PKT).
   * Indexes: shopping_sessions (store_id, status) and (store_id, cleared_at).
   */
  async todayStats({ storeId = DEFAULT_STORE_ID, now = new Date() } = {}) {
    const dayStartIso = storeDayStartIso(now);
    const sessions = db.collection('shopping_sessions');

    const [openSnap, clearedSnap] = await Promise.all([
      dashboardSnapshot('open:' + storeId, sessions.where('store_id', '==', storeId)
        .where('status', 'in', [SESSION_STATUS.ACTIVE, SESSION_STATUS.PENDING_PAYMENT])),
      dashboardSnapshot('cleared:' + dayStartIso + ':' + storeId, sessions.where('store_id', '==', storeId)
        .where('cleared_at', '>=', dayStartIso).orderBy('cleared_at', 'desc')),
    ]);

    const open = openSnap.docs.map(d => d.data());
    const cleared = clearedSnap.docs.map(d => d.data()).filter(s => s.cleared_at >= dayStartIso);
    const durations = cleared
      .map(s => (s.paid_at ? Date.parse(s.cleared_at) - Date.parse(s.paid_at) : NaN))
      .filter(ms => Number.isFinite(ms) && ms >= 0);

    return {
      store_id: storeId,
      day_start: dayStartIso,
      active_count: open.filter(s => s.status === SESSION_STATUS.ACTIVE).length,
      unpaid_count: open.filter(s => s.status === SESSION_STATUS.PENDING_PAYMENT).length,
      completed_today: cleared.length,
      avg_exit_seconds: durations.length
        ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length / 1000) : null,
      generated_at: now.toISOString(),
    };
  }

  /** Receipt QR validity window in hours (RECEIPT_TTL_HOURS, default 24) counted from payment. */
  receiptTtlMs() {
    const hours = Number(process.env.RECEIPT_TTL_HOURS);
    return (Number.isFinite(hours) && hours > 0 ? hours : 24) * 60 * 60 * 1000;
  }

  isReceiptExpired(session, qrPayload = null, now = Date.now()) {
    const paidMs = session.paid_at ? Date.parse(session.paid_at)
      : (qrPayload?.paidTimestamp ? Number(qrPayload.paidTimestamp) * 1000 : NaN);
    return Number.isFinite(paidMs) && now - paidMs > this.receiptTtlMs();
  }

  /**
   * Exit audit history for today (SDD "Exit Audit Logs"): approved/cleared exits and
   * flagged attempts (unpaid, replayed, tampered or expired receipts), newest first.
   */
  async exitAuditLogs({ now = new Date(), limit = 100 } = {}) {
    const since = storeDayStartIso(now);
    const snap = await db.collection('audit_logs').where('timestamp', '>=', since).orderBy('timestamp', 'desc').get();
    const OUTCOMES = {
      GATE_EXIT_CLEARED: ['Approved', 'Exit cleared'],
      UNPAID_EXIT_ATTEMPT: ['Alert', 'Exit attempted with an unpaid session'],
      REPLAY_EXIT_ATTEMPT: ['Alert', 'Receipt already used'],
      INVALID_SIGNATURE_TAMPER: ['Alert', 'Receipt signature invalid'],
      EXPIRED_RECEIPT_EXIT_ATTEMPT: ['Alert', 'Receipt expired'],
    };
    const rows = [];
    for (const doc of snap.docs) {
      const log = doc.data();
      const outcome = OUTCOMES[log.action] || OUTCOMES[log.event_type];
      if (!outcome || log.timestamp < since) continue;
      rows.push({
        audit_id: log.log_id || doc.id,
        session_id: log.session_id || null,
        receipt_no: log.details?.receipt_no || null,
        guard_uid: log.action === 'GATE_EXIT_CLEARED' ? log.performed_by || null : null,
        verification_result: outcome[0],
        remarks: log.details?.description || outcome[1],
        scanned_at: log.timestamp,
      });
      if (rows.length >= limit) break;
    }
    return {
      day_start: since,
      approved_count: rows.filter(r => r.verification_result === 'Approved').length,
      alert_count: rows.filter(r => r.verification_result === 'Alert').length,
      logs: rows,
    };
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
    let qrPayload = null;

    // 1. Try HMAC-SHA256 signature verification if payload has JWS dots
    if (cleanPayload.includes('.')) {
      const verification = receiptService.verifyReceipt(cleanPayload);
      if (verification.isValid && verification.payload) {
        sessionId = verification.payload.sessionId;
        qrPayload = verification.payload;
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

    // 4b. Receipt validity window (SDD QR state "Expired")
    if (this.isReceiptExpired(session, qrPayload)) {
      await anomalyService.recordAnomaly({
        type: 'EXPIRED_RECEIPT_EXIT_ATTEMPT',
        sessionId,
        actorUid: guardUid,
        actorRole: guardRole,
        severity: 'MEDIUM',
        description: `Expired exit receipt [${session.receipt?.receipt_no || sessionId}] presented after its ${this.receiptTtlMs() / 3600000}-hour validity window.`,
        metadata: { receipt_no: session.receipt?.receipt_no || null, paid_at: session.paid_at || null },
      });
      return {
        isValid: false,
        status: 'EXPIRED',
        reason: 'RECEIPT_EXPIRED',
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



      if (this.isReceiptExpired(session)) {
        const err = new Error(`Cannot clear exit: the receipt for session [${sessionId}] has expired.`);
        err.code = 'RECEIPT_EXPIRED';
        err.statusCode = 400;
        throw err;
      }

      // Atomically transition status to EXIT_CLEARED and invalidate token
      tx.update(sessionRef, {
        status: SESSION_STATUS.EXIT_CLEARED,
        gate_status: 'CLEARED',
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

    cache.invalidate('recent');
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

  /**
   * Customer scans the Gate Counter QR code to send their paid receipt
   * to the Gate Officer dashboard for packing and item verification.
   */
  async checkInAtGate({ sessionId, gateQr, customerUid }) {
    if (!sessionId || !gateQr) {
      const err = new Error('session_id and gate_qr are required.');
      err.code = 'VALIDATION_FAILED';
      err.statusCode = 400;
      throw err;
    }

    const cleanQr = String(gateQr).trim();
    const match = /^(?:SCANGO_GATE:)?(GATE-[A-Za-z0-9_-]+)$/i.exec(cleanQr);
    if (!match) {
      const err = new Error('Invalid Gate Counter QR code. Please scan the QR code at the exit gate.');
      err.code = 'INVALID_GATE_QR';
      err.statusCode = 400;
      throw err;
    }
    const gateId = match[1].toUpperCase();

    const sessionRef = db.collection('shopping_sessions').doc(String(sessionId).trim());
    const snap = await sessionRef.get();
    if (!snap.exists) {
      const err = new Error(`Shopping session [${sessionId}] not found.`);
      err.code = 'SESSION_NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }

    const session = snap.data();
    if (!customerUid || (session.customer_uid || session.customer_id) !== customerUid) {
      const err = new Error('Unauthorized: You can only check in your own session.');
      err.code = 'FORBIDDEN';
      err.statusCode = 403;
      throw err;
    }

    if (session.status === SESSION_STATUS.EXIT_CLEARED) {
      return {
        session_id: session.session_id || sessionId,
        gate_id: session.gate_id || gateId,
        gate_status: 'CLEARED',
        status: SESSION_STATUS.EXIT_CLEARED,
      };
    }

    if (session.status !== SESSION_STATUS.PAID) {
      const err = new Error('Please complete payment before scanning at the gate counter.');
      err.code = 'SESSION_NOT_PAID';
      err.statusCode = 400;
      throw err;
    }

    if (!session.receipt?.receipt_token || !session.receipt?.receipt_no) {
      await receiptService.generateReceipt(sessionRef.id, { uid: customerUid, role: 'CUSTOMER' });
    }

    const nowIso = new Date().toISOString();
    const audit = db.collection('audit_logs').doc();
    await db.runTransaction(async tx => {
      const current = (await tx.get(sessionRef)).data();
      if (!current || (current.customer_uid || current.customer_id) !== customerUid ||
          current.status !== SESSION_STATUS.PAID || current.receipt?.is_redeemed ||
          !current.receipt?.receipt_no) {
        throw Object.assign(new Error('This receipt is no longer available for gate check-in.'), {
          code: 'GATE_CHECK_IN_UNAVAILABLE', statusCode: 409,
        });
      }
      tx.update(sessionRef, {
        gate_id: gateId,
        gate_status: 'AT_GATE',
        gate_checked_in_at: nowIso,
        updated_at: nowIso,
      });
      tx.set(audit, {
        log_id: audit.id,
        session_id: sessionRef.id,
        action: 'GATE_CUSTOMER_CHECK_IN',
        event_type: 'GATE_CUSTOMER_CHECK_IN',
        performed_by: customerUid,
        user_role: 'CUSTOMER',
        details: { gate_id: gateId },
        timestamp: nowIso,
      });
    });

    logger.info(`[GateService] Customer [${customerUid}] checked in session [${sessionId}] at [${gateId}].`);

    return {
      session_id: session.session_id || sessionId,
      gate_id: gateId,
      gate_status: 'AT_GATE',
      gate_checked_in_at: nowIso,
      status: session.status,
    };
  }
}

module.exports = new GateService();
