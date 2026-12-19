process.env.NODE_ENV = 'test';
process.env.USE_MOCK_DB = 'true';
const http = require('http');
const app = require('../src/app');
const { db, auth } = require('../src/config/firebase');
const { SESSION_STATUS } = require('../src/constants/sessionStatus');
const { getSecret } = require('../src/config/secrets');
const { createReceiptQrPayload } = require('../src/utils/cryptoHelper');
const gateService = require('../src/services/gate.service');

/** SDD extras: cashier hold + daily log, guard exit-audit history, receipt expiry. */
(async () => {
  let passed = 0, failed = 0;
  const assert = (c, m) => { if (c) { console.log(`  ✅ PASS: ${m}`); passed++; } else { console.error(`  ❌ FAIL: ${m}`); failed++; } };
  const stamp = Date.now();
  const server = http.createServer(app);
  await new Promise(r => server.listen(0, r));
  const call = (method, path, token, body) => new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = http.request({ hostname: '127.0.0.1', port: server.address().port, path: `/api/v1${path}`, method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}) } }, res => {
      let out = ''; res.on('data', c => (out += c));
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(out || '{}') }));
    });
    req.on('error', reject); if (data) req.write(data); req.end();
  });
  const user = async (role) => {
    const u = await auth.createUser({ email: `${role}_${stamp}_${Math.random().toString(36).slice(2, 6)}@scango.pk` });
    await auth.setCustomUserClaims(u.uid, { role });
    return u.uid;
  };
  try {
    const cashier = await user('CASHIER'), otherCashier = await user('CASHIER'), guard = await user('GATE_GUARD');
    const sid = `SE-HOLD-${stamp}`;
    await db.collection('shopping_sessions').doc(sid).set({
      session_id: sid, store_id: 'store_isb_f7', status: SESSION_STATUS.PENDING_PAYMENT, is_locked: true,
      total_amount: 100, currency: 'PKR', items: [], customer_uid: 'cust_x', start_time: new Date().toISOString(),
    });

    console.log('\n--- Cashier hold / release ---');
    assert((await call('POST', '/cashier/flag-session', cashier, { session_id: sid, reason: '' })).status === 400, 'Hold needs a reason');
    assert((await call('POST', '/cashier/flag-session', guard, { session_id: sid, reason: 'x y z' })).status === 403, 'Guard cannot hold a session');
    const flagged = await call('POST', '/cashier/flag-session', cashier, { session_id: sid, reason: 'Cash short by 50' });
    assert(flagged.status === 200 && flagged.body.data.is_held === true, 'Cashier can hold a session');
    const blocked = await call('POST', '/cashier/verify-payment', cashier, { session_id: sid, payment_method: 'CASH', cash_received: 100 });
    assert(blocked.status === 409 && blocked.body.error.code === 'SESSION_ON_HOLD', 'Held session cannot be settled');
    assert((await call('POST', '/cashier/release-hold', cashier, { session_id: sid })).body.data.is_held === false, 'Hold can be released');
    const paid = await call('POST', '/cashier/verify-payment', cashier, { session_id: sid, payment_method: 'CASH', cash_received: 120 });
    assert(paid.status === 200 && paid.body.data.status === 'PAID', 'Released session settles normally');

    console.log('\n--- Cashier daily verified-payments log ---');
    const log = await call('GET', '/cashier/verified-payments', cashier);
    assert(log.status === 200 && log.body.data.count === 1 && log.body.data.cash_total === 100, 'Log lists today\'s own payment and cash total');
    assert((await call('GET', '/cashier/verified-payments', otherCashier)).body.data.count === 0, 'Another cashier sees only their own payments');
    assert((await call('GET', '/cashier/verified-payments', guard)).status === 403, 'Guard cannot read the cashier log');

    console.log('\n--- Receipt expiry ---');
    const secret = getSecret('RECEIPT_HMAC_SECRET', ['QR_HMAC_SECRET']);
    const oldSid = `SE-OLD-${stamp}`;
    const longAgo = new Date(Date.now() - 25 * 3600 * 1000);
    await db.collection('shopping_sessions').doc(oldSid).set({
      session_id: oldSid, store_id: 'store_isb_f7', status: SESSION_STATUS.PAID, payment_status: 'PAID', total_amount: 50,
      paid_at: longAgo.toISOString(), receipt: { receipt_no: `OLD-${stamp}-SE`, is_redeemed: false }, items: [],
    });
    const qr = createReceiptQrPayload({ sessionId: oldSid, receiptNo: `OLD-${stamp}-SE`, receiptToken: 'nonce_old_12345',
      paidAmount: 50, paidTimestamp: Math.floor(longAgo.getTime() / 1000) }, secret);
    const expired = await call('POST', '/gate/verify-receipt', guard, { raw_qr_payload: qr });
    assert(expired.body.data.isValid === false && expired.body.data.status === 'EXPIRED', 'Receipt older than 24 h is rejected as EXPIRED');
    const clear = await call('POST', '/gate/clear-exit', guard, { session_id: oldSid });
    assert(clear.status === 400 && clear.body.error.code === 'RECEIPT_EXPIRED', 'Expired receipt cannot be cleared');

    console.log('\n--- Guard exit-audit history ---');
    const freshSid = `SE-FRESH-${stamp}`;
    await db.collection('shopping_sessions').doc(freshSid).set({
      session_id: freshSid, store_id: 'store_isb_f7', status: SESSION_STATUS.PAID, payment_status: 'PAID', total_amount: 60,
      paid_at: new Date().toISOString(), receipt: { receipt_no: `FR-${stamp}-SE`, is_redeemed: false }, items: [],
    });
    assert((await call('POST', '/gate/clear-exit', guard, { session_id: freshSid })).status === 200, 'Fresh paid receipt clears');
    const logs = await call('GET', '/gate/exit-logs', guard);
    const rows = logs.body.data.logs;
    assert(logs.status === 200 && rows.some(r => r.session_id === freshSid && r.verification_result === 'Approved'), 'History shows the approved exit');
    assert(rows.some(r => r.session_id === oldSid && r.verification_result === 'Alert' && /expired/i.test(r.remarks)), 'History shows the expired-receipt alert');
    assert((await call('GET', '/gate/exit-logs', cashier)).status === 403, 'Cashier cannot read the exit history');
  } catch (e) {
    console.error(e); failed++;
  }
  server.close();
  console.log(`SUMMARY: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
