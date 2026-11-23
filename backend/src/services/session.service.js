/**
 * Shopping Session Domain Service
 * Manages retail shopping session initiation, exclusivity validation, and lifecycle state.
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 12.3 & docs/PRD.md Section 7
 */

const { db } = require('../config/firebase');
const logger = require('../config/logger');
const { SESSION_STATUS, ACTIVE_STATUSES } = require('../constants/sessionStatus');

class SessionService {
  /**
   * Generate an Air University format session identifier: SE-XXXXXX-AU
   * @returns {string} 6-digit zero-padded session ID string
   */
  _generateSessionId() {
    const randomDigits = Math.floor(100000 + Math.random() * 900000); // 6-digit random number (100000-999999)
    return `SE-${randomDigits}-AU`;
  }

  /**
   * Find existing active or pending shopping session for a customer
   * @param {string} customerUid - Firebase user UID
   * @returns {Promise<Object|null>} Active session or null
   */
  async getActiveSessionByCustomer(customerUid) {
    try {
      if (!customerUid) return null;

      // Query sessions for customer
      const snapshot = await db
        .collection('shopping_sessions')
        .where('customer_uid', '==', customerUid)
        .get();

      if (snapshot.empty) return null;

      // Filter for active or pending status
      for (const doc of snapshot.docs) {
        const session = doc.data();
        if (ACTIVE_STATUSES.includes(session.status)) {
          return session;
        }
      }

      return null;
    } catch (error) {
      logger.error(`Error querying active session for user ${customerUid}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Start a new shopping session for a customer
   * Validates exclusivity (customer cannot have multiple concurrent active sessions)
   *
   * @param {Object} params
   * @param {string} params.customerUid - Shopper's Firebase UID
   * @param {string} [params.customerName] - Shopper's full name
   * @param {string} [params.storeId] - Physical store location ID (defaults to 'store_isb_f7')
   * @returns {Promise<Object>} Created session document
   */
  async startSession({ customerUid, customerName, storeId = 'store_isb_f7' }) {
    try {
      if (!customerUid) {
        throw new Error('customerUid is required to initiate a shopping session.');
      }

      // 1. Session Exclusivity Check: Reject if customer has an ongoing active session
      const existingSession = await this.getActiveSessionByCustomer(customerUid);
      if (existingSession) {
        logger.warn(
          `Session start rejected: Customer ${customerUid} already has active session ${existingSession.session_id} (${existingSession.status})`
        );
        const conflictError = new Error('Customer already has an active shopping session in progress.');
        conflictError.code = 'ACTIVE_SESSION_EXISTS';
        conflictError.status = 409;
        conflictError.details = {
          session_id: existingSession.session_id,
          status: existingSession.status,
          start_time: existingSession.start_time,
          store_id: existingSession.store_id,
        };
        throw conflictError;
      }

      // 2. Generate unique Session ID (ensuring no collision)
      let sessionId = this._generateSessionId();
      let docRef = db.collection('shopping_sessions').doc(sessionId);
      let existingDoc = await docRef.get();
      let attempts = 0;

      while (existingDoc && existingDoc.exists && attempts < 5) {
        sessionId = this._generateSessionId();
        docRef = db.collection('shopping_sessions').doc(sessionId);
        existingDoc = await docRef.get();
        attempts++;
      }

      const now = new Date().toISOString();

      // 3. Assemble Session Document Schema
      const sessionData = {
        session_id: sessionId,
        customer_uid: customerUid,
        customer_name: customerName || 'Valued Customer',
        store_id: storeId || 'store_isb_f7',
        status: SESSION_STATUS.ACTIVE,
        subtotal: 0.0,
        tax_amount: 0.0,
        total_amount: 0.0,
        currency: 'PKR',
        items: [],
        cash_otp: null,
        payment: null,
        receipt: null,
        start_time: now,
        end_time: null,
        created_at: now,
        updated_at: now,
        is_locked: false,
      };

      // 4. Save to Cloud Firestore
      await docRef.set(sessionData);

      logger.info(
        `Created shopping session [${sessionId}] for customer [${customerUid}] at store [${sessionData.store_id}]`
      );

      return sessionData;
    } catch (error) {
      if (!error.code) {
        logger.error(`Error starting shopping session: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Retrieve session document by ID
   * @param {string} sessionId
   * @returns {Promise<Object|null>}
   */
  async getSessionById(sessionId) {
    try {
      if (!sessionId) return null;
      const cleanId = String(sessionId).trim();
      const doc = await db.collection('shopping_sessions').doc(cleanId).get();
      if (!doc || !doc.exists) return null;
      return doc.data();
    } catch (error) {
      logger.error(`Error getting session ${sessionId}: ${error.message}`);
      throw error;
    }
  }
}

module.exports = new SessionService();
