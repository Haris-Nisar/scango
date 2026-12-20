const { normalizeRole } = require('../utils/roles');
const crypto = require('crypto');
const { db, auth } = require('../config/firebase');
const logger = require('../config/logger');
const { getSecret } = require('../config/secrets');
const { generate6DigitOtp, hashCashOtp, verifyCashOtp } = require('../utils/cryptoHelper');

const { staffLoginEmail } = require('../utils/staffLogin');

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

function resetDocId(email) {
  return crypto.createHash('sha256').update(email).digest('hex');
}

function resetError(message, code, statusCode = 400) {
  return Object.assign(new Error(message), { code, statusCode });
}

function invalidCode() {
  return resetError('The code is incorrect or has expired. Try again or request a new code.', 'INVALID_OTP');
}

function deliveryError() {
  return resetError('Reset email delivery is unavailable. Please try again later.', 'EMAIL_UNAVAILABLE', 503);
}

function normalizeEmail(email) {
  const normalized = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (normalized.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw resetError('Please enter a valid email address.', 'VALIDATION_FAILED');
  }
  return normalized;
}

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
    const { uid } = identity;
    const role = normalizeRole(identity.role);
    if (!['ADMIN', 'CASHIER', 'GATE_GUARD'].includes(role) ||
        (requiredRole && requiredRole !== 'ALL' &&
        (role !== 'ADMIN' || ['CASHIER', 'GATE_GUARD'].includes(requiredRole)) && requiredRole !== role)) {
      throw Object.assign(new Error('This account cannot access this workstation'), { statusCode: 403, code: 'ROLE_MISMATCH' });
    }
    return { token: idToken, user: { uid, email: identity.email, name: identity.name || identity.email, role, status: 'ACTIVE' } };

  }

  async requestPasswordResetOtp(email) {
    const normalized = normalizeEmail(email);
    const webhook = process.env.OTP_EMAIL_WEBHOOK_URL;
    const url = webhook || 'https://api.resend.com/emails';
    if (!url.startsWith('https://') ||
        (!webhook && !(process.env.RESEND_API_KEY && process.env.PASSWORD_RESET_FROM))) throw deliveryError();
    const secret = getSecret('PASSWORD_RESET_SECRET');
    let user;
    try {
      user = await auth.getUserByEmail(normalized);
    } catch (error) {
      if (error.code !== 'auth/user-not-found') throw error;
    }

    const ref = db.collection('password_reset_otps').doc(resetDocId(normalized));
    const otp = generate6DigitOtp();
    const generation = crypto.randomUUID();
    const salt = secret + ':' + generation;
    await db.runTransaction(async tx => {
      const previous = (await tx.get(ref)).data();
      const now = Date.now();
      if (previous && now - previous.sent_at < 60000) {
        throw resetError('Wait one minute before requesting another code.', 'RESET_COOLDOWN', 429);
      }
      tx.set(ref, {
        generation, uid: user?.uid ?? null, sent_at: now, expires_at: now + OTP_TTL_MS,
        otp_hash: hashCashOtp(otp, salt), attempts: 0,
      });
    });
    if (user && !user.disabled) {
      try {
        const headers = { 'Content-Type': 'application/json' };
        const credential = webhook ? process.env.OTP_EMAIL_WEBHOOK_TOKEN : process.env.RESEND_API_KEY;
        if (credential) headers.Authorization = 'Bearer ' + credential;
        const message = webhook ? { email: normalized, otp, expires_in_minutes: 10 } : {
          from: process.env.PASSWORD_RESET_FROM, to: [normalized], subject: 'Your Scan & Go password reset code',
          text: `Your verification code is ${otp}. Enter it in Scan & Go within 10 minutes to reset your password. If you did not request this, you can ignore this email.`,
        };
        const response = await fetch(url, {
          method: 'POST', headers, redirect: 'error', signal: AbortSignal.timeout(10000),
          body: JSON.stringify(message),
        });
        if (!response.ok) throw deliveryError();
      } catch {
        await db.runTransaction(async tx => {
          if ((await tx.get(ref)).data()?.generation === generation) {
            tx.update(ref, { otp_hash: null, sent_at: 0 });
          }
        });
        throw deliveryError();
      }
    }
    return { expires_in_seconds: OTP_TTL_MS / 1000 };
  }

  async verifyPasswordResetOtp({ email, otp }) {
    const ref = db.collection('password_reset_otps').doc(resetDocId(normalizeEmail(email)));
    if (typeof otp !== 'string' || !/^\d{6}$/.test(otp)) throw invalidCode();
    const secret = getSecret('PASSWORD_RESET_SECRET');
    const token = crypto.randomBytes(32).toString('hex');
    const verified = await db.runTransaction(async tx => {
      const record = (await tx.get(ref)).data();
      if (!record?.uid || !record.otp_hash || record.expires_at <= Date.now() ||
          record.attempts >= MAX_OTP_ATTEMPTS) return false;
      const salt = secret + ':' + record.generation;
      if (!verifyCashOtp(otp, salt, record.otp_hash)) {
        tx.update(ref, { attempts: record.attempts + 1 });
        return false;
      }
      tx.update(ref, {
        otp_hash: null, reset_token_hash: hashCashOtp(token, salt), reset_expires_at: Date.now() + OTP_TTL_MS,
      });
      return true;
    });
    if (!verified) throw invalidCode();
    return { verified: true, reset_token: token };
  }

  async confirmPasswordReset({ email, resetToken, newPassword }) {
    const normalized = normalizeEmail(email);
    if (typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 4096) {
      throw resetError('Use a password between 6 and 4096 characters.', 'WEAK_PASSWORD');
    }
    const invalidSession = () => resetError('Request a new code to reset your password.', 'INVALID_RESET_TOKEN');
    if (typeof resetToken !== 'string' || !/^[a-f0-9]{64}$/.test(resetToken)) throw invalidSession();
    const secret = getSecret('PASSWORD_RESET_SECRET');
    const ref = db.collection('password_reset_otps').doc(resetDocId(normalized));
    const uid = await db.runTransaction(async tx => {
      const record = (await tx.get(ref)).data();
      if (!record?.uid || !record.reset_token_hash || record.reset_expires_at <= Date.now() ||
          !verifyCashOtp(resetToken, secret + ':' + record.generation, record.reset_token_hash)) throw invalidSession();
      tx.update(ref, { reset_token_hash: null });
      return record.uid;
    });
    const user = await auth.getUserByEmail(normalized);
    if (user.uid !== uid || user.disabled) throw invalidSession();
    try {
      await auth.updateUser(uid, { password: newPassword });
    } catch {
      throw resetError('Could not save the password. Request a new code and try again.', 'PASSWORD_UPDATE_FAILED', 503);
    }
    return { message: 'Password updated successfully.' };
  }
}

module.exports = new AuthService();
