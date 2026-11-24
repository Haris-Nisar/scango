const crypto = require('crypto');
const { db } = require('../config/firebase');
const logger = require('../config/logger');
const { AUDIT_EVENT_TYPE, AUDIT_ACTION } = require('../constants/auditEvents');

/**
 * Centralized Audit Logging Service
 * Provides immutable, authoritative audit trails for security monitoring and compliance.
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 12.4 & 21
 */
class AuditService {
  /**
   * Appends an immutable audit log entry to Cloud Firestore
   * 
   * @param {Object} params
   * @param {string} [params.sessionId=null] - Shopping session ID if applicable
   * @param {string} [params.actorUid='SYSTEM'] - Auth UID of user or staff member performing action
   * @param {string} [params.actorRole='SYSTEM'] - Role of actor ('CUSTOMER', 'CASHIER', 'GATE_GUARD', 'STORE_MANAGER', 'SYSTEM')
   * @param {string} [params.eventType=AUDIT_EVENT_TYPE.SYSTEM_EVENT] - High-level categorization
   * @param {string} params.action - Canonical action name
   * @param {Object} [params.details={}] - Contextual payload
   * @param {string} [params.ip=null] - Client IP address
   * @param {string} [params.userAgent=null] - Client User-Agent
   * @param {Object} [params.req=null] - Express request object for automatic IP/agent extraction
   * @returns {Promise<Object>} Created audit log document
   */
  async logEvent({
    sessionId = null,
    actorUid = 'SYSTEM',
    actorRole = 'SYSTEM',
    eventType = AUDIT_EVENT_TYPE.SYSTEM_EVENT,
    action,
    details = {},
    ip = null,
    userAgent = null,
    req = null,
  }) {
    const logId = `AUD-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const timestamp = new Date().toISOString();

    const clientIp = ip || (req ? req.headers['x-forwarded-for'] || req.socket?.remoteAddress : null) || '127.0.0.1';
    const clientAgent = userAgent || (req ? req.headers['user-agent'] : null) || 'InternalSystem/1.0';

    const logRecord = {
      log_id: logId,
      session_id: sessionId,
      actor_uid: actorUid,
      actor_role: actorRole,
      event_type: eventType,
      action: action || AUDIT_ACTION.SYSTEM_EVENT,
      severity: details?.severity || null,
      details: details || {},
      ip_address: clientIp,
      user_agent: clientAgent,
      timestamp,
      created_at: timestamp,
    };

    try {
      await db.collection('audit_logs').doc(logId).set(logRecord);
      logger.info(`[AuditService] [${eventType}] [${action}] by [${actorUid}:${actorRole}] recorded with log ID [${logId}].`);
    } catch (e) {
      logger.error(`[AuditService] Failed to write audit log to Firestore: ${e.message}`, { error: e });
      // Non-blocking: audit failure should not crash business execution, but is logged with error priority
    }

    return logRecord;
  }

  /**
   * Helper specifically for security anomalies, fraud attempts, and access violations
   */
  async logSecurityAlert({
    sessionId = null,
    actorUid = 'SYSTEM',
    actorRole = 'SYSTEM',
    action,
    severity = 'HIGH',
    details = {},
    req = null,
  }) {
    logger.warn(`[AuditService] 🚨 SECURITY ALERT [${action}] flagged by [${actorUid}:${actorRole}] - Severity: ${severity}`);
    return this.logEvent({
      sessionId,
      actorUid,
      actorRole,
      eventType: AUDIT_EVENT_TYPE.SECURITY_ALERT,
      action,
      details: {
        ...details,
        severity,
      },
      req,
    });
  }

  /**
   * Queries audit logs with pagination and multi-field filtering
   */
  async queryLogs({
    sessionId = null,
    actorUid = null,
    eventType = null,
    action = null,
    limit = 50,
    offset = 0,
  } = {}) {
    let logs = [];
    try {
      const snap = await db.collection('audit_logs').get();
      if (!snap.empty) {
        snap.forEach((doc) => {
          logs.push(doc.data());
        });
      }
    } catch (e) {
      logger.warn(`[AuditService] Error querying audit_logs: ${e.message}`);
    }

    // Apply In-Memory Filters
    if (sessionId) {
      logs = logs.filter((l) => l.session_id === sessionId);
    }
    if (actorUid) {
      logs = logs.filter((l) => l.actor_uid === actorUid);
    }
    if (eventType) {
      logs = logs.filter((l) => l.event_type === eventType);
    }
    if (action) {
      logs = logs.filter((l) => l.action === action);
    }

    // Sort descending by timestamp
    logs.sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));

    const total = logs.length;
    const paginated = logs.slice(offset, offset + limit);

    return {
      total,
      limit,
      offset,
      logs: paginated,
    };
  }

  /**
   * Retrieves a single audit log entry by log ID
   */
  async getLogById(logId) {
    if (!logId) return null;
    try {
      const doc = await db.collection('audit_logs').doc(logId).get();
      if (doc.exists) {
        return doc.data();
      }
    } catch (e) {
      logger.warn(`[AuditService] Error getting log ${logId}: ${e.message}`);
    }
    return null;
  }
}

module.exports = new AuditService();
