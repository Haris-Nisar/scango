const crypto = require('crypto');
const { db } = require('../config/firebase');
const logger = require('../config/logger');
const auditService = require('./audit.service');
const { AUDIT_EVENT_TYPE, AUDIT_ACTION } = require('../constants/auditEvents');

/**
 * Security Anomaly Detection & Incident Alerting Service (EPIC-17 / SG-050)
 * Reference: docs/SECURITY_AND_ACCESS.md Section 17 & docs/FEATURE_TICKETS.md SG-050
 */
class AnomalyService {
  /**
   * Records a security anomaly event, writes to /security_alerts and /audit_logs,
   * and triggers high-priority alert logging.
   */
  async recordAnomaly({
    type,
    sessionId = null,
    actorUid = 'SYSTEM',
    actorRole = 'SYSTEM',
    severity = 'HIGH',
    description,
    metadata = {},
    req = null,
  }) {
    const alertId = `ALT-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const timestamp = new Date().toISOString();

    const clientIp = (req ? req.headers['x-forwarded-for'] || req.socket?.remoteAddress : null) || '127.0.0.1';
    const clientAgent = (req ? req.headers['user-agent'] : null) || 'InternalSecurityEngine/1.0';

    const alertRecord = {
      alert_id: alertId,
      anomaly_type: type,
      session_id: sessionId,
      actor_uid: actorUid,
      actor_role: actorRole,
      severity, // 'CRITICAL', 'HIGH', 'MEDIUM'
      description,
      metadata: metadata || {},
      ip_address: clientIp,
      user_agent: clientAgent,
      is_resolved: false,
      resolved_at: null,
      resolved_by: null,
      resolution_notes: null,
      created_at: timestamp,
      timestamp,
    };

    try {
      await db.collection('security_alerts').doc(alertId).set(alertRecord);
      logger.warn(`[AnomalyService] 🚨 SECURITY INCIDENT [${type}] (${severity}) logged [${alertId}]: ${description}`);

      // Also append to centralized immutable audit_logs
      await auditService.logSecurityAlert({
        sessionId,
        actorUid,
        actorRole,
        action: type,
        severity,
        details: {
          alert_id: alertId,
          description,
          ...metadata,
        },
        req,
      });
    } catch (e) {
      logger.error(`[AnomalyService] Error writing security alert to Firestore: ${e.message}`, { error: e });
    }

    return alertRecord;
  }

  // --- Specialized Anomaly Triggers matching docs/SECURITY_AND_ACCESS.md Section 17 ---

  /**
   * 1. UNPAID_EXIT_ATTEMPT: Exit QR scanned while session is ACTIVE or PENDING_PAYMENT
   */
  async recordUnpaidExitAttempt({ sessionId, actorUid, totalAmount, req }) {
    return this.recordAnomaly({
      type: 'UNPAID_EXIT_ATTEMPT',
      sessionId,
      actorUid,
      actorRole: 'CUSTOMER',
      severity: 'HIGH',
      description: `Customer attempted store exit turnstile with unpaid cart (Payable Total: PKR ${totalAmount || 0}).`,
      metadata: { total_amount: totalAmount },
      req,
    });
  }

  /**
   * 2. REPLAY_EXIT_ATTEMPT: Redeemed receipt scanned second time at exit gate
   */
  async recordReplayExitAttempt({ sessionId, receiptNo, redeemedAt, redeemedBy, actorUid, req }) {
    return this.recordAnomaly({
      type: 'REPLAY_EXIT_ATTEMPT',
      sessionId,
      actorUid: actorUid || 'UNKNOWN_CUSTOMER',
      actorRole: 'CUSTOMER',
      severity: 'CRITICAL',
      description: `Replay exit attempt detected for redeemed receipt [${receiptNo || sessionId}]. Previously redeemed at ${redeemedAt} by guard ${redeemedBy}.`,
      metadata: { receipt_no: receiptNo, redeemed_at: redeemedAt, redeemed_by: redeemedBy },
      req,
    });
  }

  /**
   * 3. INVALID_SIGNATURE_TAMPER: HMAC-SHA256 signature validation failure
   */
  async recordSignatureTamperAttempt({ sessionId, rawPayload, req }) {
    return this.recordAnomaly({
      type: 'INVALID_SIGNATURE_TAMPER',
      sessionId,
      actorUid: 'MALICIOUS_CLIENT',
      actorRole: 'CUSTOMER',
      severity: 'CRITICAL',
      description: 'HMAC-SHA256 signature mismatch detected. Digital QR token was tampered or generated counterfeit.',
      metadata: { raw_payload_preview: rawPayload ? rawPayload.substring(0, 40) + '...' : null },
      req,
    });
  }

  /**
   * 4. OTP_BRUTE_FORCE: 3 consecutive incorrect OTP entries
   */
  async recordOtpBruteForce({ sessionId, cashierUid, attemptsCount, req }) {
    return this.recordAnomaly({
      type: 'OTP_BRUTE_FORCE',
      sessionId,
      actorUid: cashierUid,
      actorRole: 'CASHIER',
      severity: 'HIGH',
      description: `Excessive incorrect OTP verification attempts (${attemptsCount}) against session [${sessionId}]. OTP permanently locked.`,
      metadata: { cashier_uid: cashierUid, attempts_count: attemptsCount },
      req,
    });
  }

  /**
   * 5. HIGH_VALUE_CART_CANCEL: Cart exceeding PKR 10,000 cancelled after items scanned
   */
  async recordHighValueCancel({ sessionId, customerUid, totalAmount, reason, req }) {
    return this.recordAnomaly({
      type: 'HIGH_VALUE_CART_CANCEL',
      sessionId,
      actorUid: customerUid,
      actorRole: 'CUSTOMER',
      severity: 'HIGH',
      description: `High-value basket cancelled (Total: PKR ${totalAmount}). Reason: ${reason || 'Customer cancellation'}.`,
      metadata: { total_amount: totalAmount, cancel_reason: reason },
      req,
    });
  }

  /**
   * Lists security alerts with filtering and pagination
   */
  async getAlerts({
    severity = null,
    isResolved = null,
    sessionId = null,
    limit = 50,
    offset = 0,
  } = {}) {
    let alerts = [];
    try {
      const snap = await db.collection('security_alerts').get();
      if (!snap.empty) {
        snap.forEach((doc) => {
          alerts.push(doc.data());
        });
      }
    } catch (e) {
      logger.warn(`[AnomalyService] Error reading security_alerts: ${e.message}`);
    }

    if (severity) {
      alerts = alerts.filter((a) => a.severity === severity);
    }
    if (isResolved !== null) {
      const targetResolved = isResolved === 'true' || isResolved === true;
      alerts = alerts.filter((a) => a.is_resolved === targetResolved);
    }
    if (sessionId) {
      alerts = alerts.filter((a) => a.session_id === sessionId);
    }

    alerts.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

    const total = alerts.length;
    const paginated = alerts.slice(offset, offset + limit);

    return {
      total,
      limit,
      offset,
      alerts: paginated,
    };
  }

  /**
   * Returns summary KPIs for manager dashboard
   */
  async getAlertsSummary() {
    let alerts = [];
    try {
      const snap = await db.collection('security_alerts').get();
      if (!snap.empty) {
        snap.forEach((doc) => {
          alerts.push(doc.data());
        });
      }
    } catch (e) {
      logger.warn(`[AnomalyService] Error reading security_alerts summary: ${e.message}`);
    }

    const total = alerts.length;
    const unacknowledged = alerts.filter((a) => !a.is_resolved).length;
    const critical = alerts.filter((a) => a.severity === 'CRITICAL').length;
    const high = alerts.filter((a) => a.severity === 'HIGH').length;
    const medium = alerts.filter((a) => a.severity === 'MEDIUM').length;

    return {
      total,
      unacknowledged,
      critical,
      high,
      medium,
    };
  }

  /**
   * Resolves or acknowledges a security alert
   */
  async resolveAlert({ alertId, managerUid, resolutionNotes = '' }) {
    if (!alertId) {
      throw new Error('alertId is required');
    }

    const docRef = db.collection('security_alerts').doc(alertId);
    const doc = await docRef.get();
    if (!doc.exists) {
      return null;
    }

    const now = new Date().toISOString();
    const updateData = {
      is_resolved: true,
      resolved_at: now,
      resolved_by: managerUid || 'STORE_MANAGER',
      resolution_notes: resolutionNotes || 'Resolved by Store Manager',
    };

    await docRef.update(updateData);
    logger.info(`[AnomalyService] Security Alert [${alertId}] marked RESOLVED by [${managerUid}].`);

    return {
      ...doc.data(),
      ...updateData,
    };
  }
}

module.exports = new AnomalyService();
