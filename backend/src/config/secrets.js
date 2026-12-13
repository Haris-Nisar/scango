/**
 * Central secret resolution.
 *
 * Secrets are read ONLY from environment variables. There are no hard-coded
 * fallbacks for real environments. When NODE_ENV === 'test' a clearly named,
 * test-only value is used so the automated test suite can run without
 * credentials. In any other environment a missing secret raises a 503
 * SECRET_NOT_CONFIGURED error at the point of use.
 */

const TEST_ONLY_SECRETS = Object.freeze({
  JAZZCASH_INTEGRITY_SALT: 'TEST_ONLY_jazzcash_integrity_salt',
  EASYPAISA_HASH_KEY: 'TEST_ONLY_easypaisa_hash_key',
  PASSWORD_RESET_SECRET: 'TEST_ONLY_password_reset_secret',
  CASH_OTP_SALT: 'TEST_ONLY_cash_otp_salt',
  RECEIPT_HMAC_SECRET: 'TEST_ONLY_receipt_hmac_secret',
});

/**
 * Returns the secret for `name` (optionally accepting legacy alias env names).
 * @param {string} name Canonical env var name
 * @param {string[]} [aliases] Alternative env var names checked after `name`
 * @returns {string}
 */
function getSecret(name, aliases = []) {
  for (const key of [name, ...aliases]) {
    const value = process.env[key];
    if (value && value.trim()) return value;
  }
  if (process.env.NODE_ENV === 'test' && TEST_ONLY_SECRETS[name]) {
    return TEST_ONLY_SECRETS[name];
  }
  const err = new Error(`Server misconfiguration: ${name} is not set`);
  err.code = 'SECRET_NOT_CONFIGURED';
  err.statusCode = 503;
  throw err;
}

module.exports = { getSecret, TEST_ONLY_SECRETS };
