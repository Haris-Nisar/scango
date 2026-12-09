const { db, auth } = require('../config/firebase');
const logger = require('../config/logger');

const { staffLoginEmail } = require('../utils/staffLogin');

class AuthService {
  /**
   * Register or initialize a user profile in Firestore
   */
  async registerUserProfile({ uid, full_name, email, phone = null, role = 'CUSTOMER' }) {
    try {
      const userRef = db.collection('users').doc(uid);
      const userDoc = await userRef.get().catch(() => null);

      if (userDoc && userDoc.exists) {
        logger.info(`User profile already exists for UID: ${uid}`);
        return {
          isNew: false,
          user: userDoc.data(),
        };
      }

      const userData = {
        uid,
        full_name: full_name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone ? phone.trim() : null,
        role: role || 'CUSTOMER',
        created_at: new Date().toISOString(),
        is_active: true,
        saved_payment_methods: [],
      };

      await userRef.set(userData);
      logger.info(`Created new user profile in Firestore for UID: ${uid} (Role: ${userData.role})`);

      return {
        isNew: true,
        user: userData,
      };
    } catch (error) {
      logger.error(`Error in registerUserProfile for UID ${uid}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Retrieve a user profile document from Firestore
   */
  async getUserProfile(uid) {
    try {
      const userRef = db.collection('users').doc(uid);
      const userDoc = await userRef.get().catch(() => null);

      if (!userDoc || !userDoc.exists) {
        return null;
      }

      return userDoc.data();
    } catch (error) {
      logger.error(`Error in getUserProfile for UID ${uid}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Staff & Admin portal login
   */
  async loginStaff({ email, password, requiredRole }) {
    const apiKey = process.env.FIREBASE_WEB_API_KEY;
    if (!apiKey) throw Object.assign(new Error('Staff sign-in is not configured'), { statusCode: 503 });
    const response = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' +
      encodeURIComponent(apiKey), {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: staffLoginEmail(email), password, returnSecureToken: true }),
    });
    if (!response.ok) {
      throw Object.assign(new Error('Unable to sign in with these credentials'), { statusCode: 401, code: 'INVALID_CREDENTIALS' });
    }
    const { idToken } = await response.json();
    const identity = await auth.verifyIdToken(idToken, true);
    const { role, uid } = identity;
    if (!['ADMIN', 'STORE_MANAGER', 'CASHIER', 'GATE_GUARD'].includes(role) ||
        (requiredRole && requiredRole !== 'ALL' && role !== 'ADMIN' && requiredRole !== role)) {
      throw Object.assign(new Error('This account cannot access this workstation'), { statusCode: 403, code: 'ROLE_MISMATCH' });
    }
    return { token: idToken, user: { uid, email: identity.email, name: identity.name || identity.email, role, status: 'ACTIVE' } };

  }
}

module.exports = new AuthService();
