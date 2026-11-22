const { db, auth } = require('../config/firebase');
const logger = require('../config/logger');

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

      // Set Custom User Claim in Firebase Auth
      try {
        await auth.setCustomUserClaims(uid, { role: userData.role });
        logger.info(`Set custom claim role='${userData.role}' for UID: ${uid}`);
      } catch (claimErr) {
        // Log warning if running in mock/offline mode without live Auth project
        logger.warn(`Could not set custom user claims on Firebase Auth: ${claimErr.message}`);
      }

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
}

module.exports = new AuthService();
