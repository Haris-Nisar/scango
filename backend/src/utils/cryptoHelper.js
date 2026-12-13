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
 * Generates cryptographically secure 6-digit numeric OTP code
 * Range: 100000 to 999999 inclusive
 * @returns {string} 6-digit OTP code string
 */
function generate6DigitOtp() {
  return crypto.randomInt(100000, 1000000).toString();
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

/**
 * Creates cryptographically signed Base64URL JWS token for exit QR receipts
 * Format: [HEADER].[PAYLOAD].[HMAC-SHA256 SIGNATURE]
 * Reference: docs/SECURITY_AND_ACCESS.md Section 13.1
 * 
 * @param {Object} params
 * @param {string} params.sessionId
 * @param {string} params.receiptNo
 * @param {string} params.receiptToken UUID nonce
 * @param {number} params.paidAmount
 * @param {number} [params.paidTimestamp]
 * @param {string} secret QR HMAC secret key
 * @returns {string} Raw signed QR payload
 */
function createReceiptQrPayload({ sessionId, receiptNo, receiptToken, paidAmount, paidTimestamp }, secret) {
  if (!sessionId || !receiptNo || !receiptToken || !secret) {
    throw new Error('sessionId, receiptNo, receiptToken, and secret are required to generate QR payload');
  }

  const header = {
    alg: 'HS256',
    typ: 'JWT',
  };

  const ts = paidTimestamp || Math.floor(Date.now() / 1000);

  const payload = {
    sessionId,
    receiptNo,
    token: receiptToken,
    nonce: receiptToken,
    paidAmount: Number(paidAmount),
    paidTimestamp: ts,
    timestamp: ts,
  };

  const encodedHeader = Buffer.from(JSON.stringify(header), 'utf8').toString('base64url');
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signingInput = `${encodedHeader}.${encodedPayload}`;

  const signature = crypto.createHmac('sha256', secret).update(signingInput).digest('base64url');

  return `${signingInput}.${signature}`;
}

/**
 * Validates and decodes signed exit QR receipt payload using timing-safe signature comparison
 * 
 * @param {string} rawQrPayload
 * @param {string} secret
 * @returns {Object} { isValid: boolean, payload?: Object, error?: string }
 */
function verifyReceiptQrPayload(rawQrPayload, secret) {
  if (!rawQrPayload || typeof rawQrPayload !== 'string' || !secret) {
    return { isValid: false, error: 'MISSING_PAYLOAD_OR_SECRET' };
  }

  const parts = rawQrPayload.split('.');
  if (parts.length !== 2 && parts.length !== 3) {
    return { isValid: false, error: 'INVALID_PAYLOAD_FORMAT' };
  }

  try {
    let signingInput, signature, payloadPart;
    if (parts.length === 3) {
      signingInput = `${parts[0]}.${parts[1]}`;
      payloadPart = parts[1];
      signature = parts[2];
    } else {
      signingInput = parts[0];
      payloadPart = parts[0];
      signature = parts[1];
    }

    const computedBase64Url = crypto.createHmac('sha256', secret).update(signingInput).digest('base64url');
    const computedHex = crypto.createHmac('sha256', secret).update(signingInput).digest('hex');

    const bufSig = Buffer.from(signature, 'utf8');
    const bufComputed1 = Buffer.from(computedBase64Url, 'utf8');
    const bufComputed2 = Buffer.from(computedHex, 'utf8');

    let isValid = false;
    if (bufSig.length === bufComputed1.length && crypto.timingSafeEqual(bufSig, bufComputed1)) {
      isValid = true;
    } else if (bufSig.length === bufComputed2.length && crypto.timingSafeEqual(bufSig, bufComputed2)) {
      isValid = true;
    }

    if (!isValid) {
      return { isValid: false, error: 'SIGNATURE_MISMATCH' };
    }

    const decodedPayload = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'));
    return { isValid: true, payload: decodedPayload };
  } catch (err) {
    return { isValid: false, error: 'MALFORMED_PAYLOAD', details: err.message };
  }
}

module.exports = {
  createHmacSha256,
  verifyHmacSha256,
  generateTxnRef,
  generate4DigitOtp,
  generate6DigitOtp,
  hashCashOtp,
  verifyCashOtp,
  createReceiptQrPayload,
  verifyReceiptQrPayload,
};
