const assert = require('node:assert/strict');
const { getSecret, TEST_ONLY_SECRETS } = require('../src/config/secrets');

const saved = { NODE_ENV: process.env.NODE_ENV, CASH_OTP_SALT: process.env.CASH_OTP_SALT };
try {
  delete process.env.CASH_OTP_SALT;

  process.env.NODE_ENV = 'test';
  assert.equal(getSecret('CASH_OTP_SALT'), TEST_ONLY_SECRETS.CASH_OTP_SALT);
  console.log('✅ Test 1 PASSED: test-only value used when NODE_ENV=test');

  for (const env of ['production', 'development']) {
    process.env.NODE_ENV = env;
    assert.throws(() => getSecret('CASH_OTP_SALT'), err => err.statusCode === 503 && err.code === 'SECRET_NOT_CONFIGURED');
  }
  console.log('✅ Test 2 PASSED: missing secret outside test throws 503 SECRET_NOT_CONFIGURED');

  process.env.CASH_OTP_SALT = 'from-env';
  assert.equal(getSecret('CASH_OTP_SALT'), 'from-env');
  console.log('✅ Test 3 PASSED: env value takes precedence');
  console.log('🎉 ALL SECRET RESOLUTION TESTS PASSED SUCCESSFULLY!');
} finally {
  for (const [k, v] of Object.entries(saved)) {
    if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
}
