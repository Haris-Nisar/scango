const crypto = require('crypto');

/**
 * Cryptographic Utility for Payment Gateway Signatures and Token Integrity
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 11 & 22
 */

/**
 * Computes HMAC-SHA256 digest
 * @param {string} payload Data string to sign
 * @param {string} secret Secret key or integrity salt
 * @returns {string} Hex encoded signature
 */
function createHmacSha256(payload, secret) {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

/**
 * Safely verifies HMAC-SHA256 signature using timing-safe comparison
 * @param {string} payload Data string
 * @param {string} secret Secret key
 * @param {string} signature Expected signature
 * @returns {boolean} True if signature matches
 */
function verifyHmacSha256(payload, secret, signature) {
  if (!signature || !secret || !payload) return false;
  try {
    const computed = createHmacSha256(payload, secret);
    const bufA = Buffer.from(computed, 'utf8');
    const bufB = Buffer.from(signature, 'utf8');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

/**
 * Generates unique transaction reference ID
 * @param {string} gateway Gateway identifier (JC, EP, CARD)
 * @returns {string} Formatted transaction reference
 */
function generateTxnRef(gateway = 'JC') {
  const ts = Date.now();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `TXN-${gateway.toUpperCase()}-${ts}-${rand}`;
}

/**
 * Generates cryptographically secure 4-digit numeric OTP code
 * Range: 1000 to 9999 inclusive
 * Reference: docs/SECURITY_AND_ACCESS.md Section 12
 * @returns {string} 4-digit OTP code string
 */
function generate4DigitOtp() {
  return crypto.randomInt(1000, 10000).toString();
}

/**
 * Computes salted SHA-256 hash of a Cash OTP code
 * @param {string} otpCode 4-digit numeric code
 * @param {string} salt Salt secret
 * @returns {string} Hex encoded SHA-256 hash
 */
function hashCashOtp(otpCode, salt) {
  if (!otpCode || !salt) {
    throw new Error('Both otpCode and salt are required for OTP hashing');
  }
  return crypto.createHash('sha256').update(`${otpCode}:${salt}`).digest('hex');
}

/**
 * Verifies candidate OTP code against stored salted hash using timing-safe comparison
 * @param {string} candidateOtp Plaintext candidate code
 * @param {string} salt Salt secret
 * @param {string} storedHash Stored SHA-256 hash
 * @returns {boolean} True if candidate matches hash
 */
function verifyCashOtp(candidateOtp, salt, storedHash) {
  if (!candidateOtp || !salt || !storedHash) return false;
  try {
    const computed = hashCashOtp(candidateOtp, salt);
    const bufA = Buffer.from(computed, 'utf8');
    const bufB = Buffer.from(storedHash, 'utf8');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

module.exports = {
  createHmacSha256,
  verifyHmacSha256,
  generateTxnRef,
  generate4DigitOtp,
  hashCashOtp,
  verifyCashOtp,
};
