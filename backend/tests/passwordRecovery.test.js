const assert = require('node:assert/strict');
const crypto = require('node:crypto');

// Use an isolated in-memory Firestore and mail sink. Optionally use local Firebase
// Auth for credential update and sign-in checks when the emulator is available.
process.env.NODE_ENV = 'test';
process.env.USE_MOCK_DB = 'true';
process.env.RESEND_API_KEY = 'test-key';
process.env.PASSWORD_RESET_FROM = 'test@example.test';
delete process.env.OTP_EMAIL_WEBHOOK_URL;
const emulator = process.env.FIREBASE_AUTH_EMULATOR_HOST;
if (emulator && !/^127\.0\.0\.1:\d+$/.test(emulator)) throw new Error('Expected a loopback Auth emulator');
if (emulator) process.env.FIREBASE_PROJECT_ID = 'demo-scango-reset';
const { db, admin, auth } = require('../src/config/firebase');
const app = require('../src/app');
const originalFetch = global.fetch;

async function run() {
  const email = crypto.randomUUID() + '@example.test';
  const oldPassword = crypto.randomUUID();
  const newPassword = crypto.randomUUID();
  const ref = db.collection('password_reset_otps').doc(crypto.createHash('sha256').update(email).digest('hex'));
  const identity = emulator ? admin.auth() : auth;
  if (emulator) {
    auth.getUserByEmail = identity.getUserByEmail.bind(identity);
    auth.updateUser = identity.updateUser.bind(identity);
  }
  const user = await identity.createUser({ email, password: oldPassword });
  const codes = [];
  let deliveryFails = false;
  global.fetch = async (url, options) => {
    assert.equal(url, 'https://api.resend.com/emails');
    const mail = JSON.parse(options.body);
    assert.deepEqual(mail.to, [email]);
    codes.push(mail.text.match(/\b\d{6}\b/)[0]);
    return { ok: !deliveryFails };
  };
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const post = async (action, fields = {}) => {
    const response = await originalFetch('http://127.0.0.1:' + server.address().port +
      '/api/v1/auth/password-reset/' + action, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, ...fields }) });
    return { status: response.status, body: await response.json() };
  };
  try {
    const absent = await post('request-otp', { email: 'unknown@example.test' });
    assert.equal(absent.status, 200);
    assert.equal(codes.length, 0);
    deliveryFails = true;
    assert.equal((await post('request-otp')).status, 503);
    deliveryFails = false;
    const sent = await post('request-otp');
    assert.deepEqual(sent.body, absent.body);
    assert.deepEqual(sent.body.data, { expires_in_seconds: 600 });
    assert.equal((await post('request-otp')).status, 429);
    const originalCode = codes.at(-1);
    for (let i = 0; i < 5; i++) assert.equal((await post('verify-otp', { otp: '000000' })).status, 400);
    assert.equal((await post('verify-otp', { otp: originalCode })).status, 400);
    await ref.update({ sent_at: 0 });
    assert.equal((await post('request-otp')).status, 200);
    await ref.update({ expires_at: Date.now() - 1 });
    assert.equal((await post('verify-otp', { otp: codes.at(-1) })).status, 400);
    await ref.update({ sent_at: 0 });
    assert.equal((await post('request-otp')).status, 200);
    const otp = codes.at(-1);
    const attempts = await Promise.all([post('verify-otp', { otp }), post('verify-otp', { otp })]);
    assert.deepEqual(attempts.map(a => a.status).sort(), [200, 400]);
    const reset = { reset_token: attempts.find(a => a.status === 200).body.data.reset_token, new_password: newPassword };
    assert.equal((await post('confirm', { ...reset, email: 'unknown@example.test' })).status, 400);
    const confirmations = await Promise.all([post('confirm', reset), post('confirm', reset)]);
    assert.deepEqual(confirmations.map(a => a.status).sort(), [200, 400]);
    if (emulator) {
      async function signIn(password) {
        const response = await originalFetch('http://' + emulator +
          '/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, returnSecureToken: true }) });
        return response.json();
      }
      assert.equal((await signIn(newPassword)).localId, user.uid);
      assert.match((await signIn(oldPassword)).error.message, /INVALID_PASSWORD|INVALID_LOGIN_CREDENTIALS/);
      console.log('Firebase Auth emulator accepted the new password and rejected the old password.');
    } else {
      assert.equal((await auth.getUserByEmail(email)).password, newPassword);
    }
    console.log('Password recovery API checks passed.');
  } finally {
    global.fetch = originalFetch;
    await new Promise(resolve => server.close(resolve));
  }
}
run().catch(error => { console.error(error.message); process.exitCode = 1; });
