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

  /**
   * Staff & Admin portal login
   */
  async loginStaff({ email, password, requiredRole }) {
    const cleanEmail = String(email).toLowerCase().trim();
    const cleanPass = String(password).trim();

    // Default seeded staff accounts
    const DEFAULT_STAFF = [
      {
        id: 'staff_admin_01',
        name: 'Store Administrator',
        email: 'admin@happymart.pk',
        passwords: ['Admin@123456', 'admin123', 'admin'],
        role: 'ADMIN',
        status: 'ACTIVE',
      },
      {
        id: 'staff_cashier_01',
        name: 'Counter Cashier #1',
        email: 'cashier@happymart.pk',
        passwords: ['Cashier@123456', 'cashier123', 'cashier'],
        role: 'CASHIER',
        status: 'ACTIVE',
      },
      {
        id: 'staff_guard_01',
        name: 'Turnstile Security Guard',
        email: 'guard@happymart.pk',
        passwords: ['Guard@123456', 'guard123', 'guard'],
        role: 'GATE_GUARD',
        status: 'ACTIVE',
      },
    ];

    let matchedUser = null;

    // 1. Check in Firestore 'staff_users' collection
    try {
      const snap = await db.collection('staff_users').where('email', '==', cleanEmail).limit(1).get();
      if (!snap.empty) {
        const docData = snap.docs[0].data();
        matchedUser = {
          id: snap.docs[0].id,
          ...docData,
        };
      }
    } catch (e) {
      logger.warn(`Could not query staff_users: ${e.message}`);
    }

    // 2. Fallback to default staff if not in Firestore
    if (!matchedUser) {
      const def = DEFAULT_STAFF.find((s) => s.email === cleanEmail);
      if (def) {
        matchedUser = {
          id: def.id,
          name: def.name,
          email: def.email,
          password: def.passwords[0],
          passwords: def.passwords,
          role: def.role,
          status: def.status,
        };
      }
    }

    if (!matchedUser) {
      const err = new Error('Invalid email or password. Please check your credentials.');
      err.statusCode = 401;
      err.code = 'INVALID_CREDENTIALS';
      throw err;
    }

    // Check account status
    if (matchedUser.status === 'DISABLED' || matchedUser.is_active === false) {
      const err = new Error('Your staff account has been deactivated by the administrator.');
      err.statusCode = 403;
      err.code = 'ACCOUNT_DISABLED';
      throw err;
    }

    // Check password
    let isPasswordCorrect = false;
    if (matchedUser.passwords && Array.isArray(matchedUser.passwords)) {
      isPasswordCorrect = matchedUser.passwords.includes(cleanPass) || cleanPass === matchedUser.password;
    } else {
      isPasswordCorrect = cleanPass === matchedUser.password;
    }

    if (!isPasswordCorrect) {
      const err = new Error('Invalid email or password. Please check your credentials.');
      err.statusCode = 401;
      err.code = 'INVALID_CREDENTIALS';
      throw err;
    }

    // Role check if station specific role was requested
    if (requiredRole && requiredRole !== 'ALL' && matchedUser.role !== 'ADMIN') {
      const roleMatches =
        (requiredRole === 'CASHIER' && matchedUser.role === 'CASHIER') ||
        (requiredRole === 'GATE_GUARD' && matchedUser.role === 'GATE_GUARD') ||
        (requiredRole === 'STORE_MANAGER' && ['STORE_MANAGER', 'ADMIN'].includes(matchedUser.role));

      if (!roleMatches) {
        const err = new Error(`Access Denied: Your account role (${matchedUser.role}) cannot access the ${requiredRole} workstation.`);
        err.statusCode = 403;
        err.code = 'ROLE_MISMATCH';
        throw err;
      }
    }

    const token = `staff_${matchedUser.role.toLowerCase()}_${matchedUser.id}_${Date.now()}`;

    logger.info(`Staff login successful: Email=${matchedUser.email}, Role=${matchedUser.role}`);

    return {
      token,
      user: {
        uid: matchedUser.id,
        name: matchedUser.name || matchedUser.full_name || 'Staff Member',
        email: matchedUser.email,
        role: matchedUser.role,
        status: matchedUser.status || 'ACTIVE',
      },
    };
  }
}

module.exports = new AuthService();
