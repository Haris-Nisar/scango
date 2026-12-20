process.env.NODE_ENV = 'test';
process.env.USE_MOCK_DB = 'true';
const http = require('http');
const app = require('../src/app');
const { auth, db } = require('../src/config/firebase');

(async () => {
  let passed = 0, failed = 0;
  const check = (c, m) => { if (c) { console.log(`  ✅ PASS: ${m}`); passed++; } else { console.error(`  ❌ FAIL: ${m}`); failed++; } };
  const server = http.createServer(app);
  await new Promise(r => server.listen(0, r));
  const call = (method, p, token, body) => new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = http.request({ hostname: '127.0.0.1', port: server.address().port, path: '/api/v1' + p, method,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}) } }, res => {
      let out = ''; res.on('data', c => (out += c)); res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(out || '{}') }));
    });
    req.on('error', reject); if (data) req.write(data); req.end();
  });
  const cust = await auth.createUser({ email: `c_${Date.now()}@x.pk` });
  await auth.setCustomUserClaims(cust.uid, { role: 'CUSTOMER' });
  const seed = async (id) => db.collection('shopping_sessions').doc(id).set({
    session_id: id, customer_uid: cust.uid, status: 'PENDING_PAYMENT', frozen_at: 'f1', is_locked: true, total_amount: 500, subtotal: 500,
    items: [{ barcode: '1', name: 'Milk', quantity: 1, unit_price: 500, total_price: 500 }], currency: 'PKR',
  });

  for (const [gw, mobile] of [['JAZZCASH', '03221234141'], ['EASYPAISA', '03451234111'], ['CARD'], ['HBL']]) {
    process.env.PAYMENT_MODE = 'sandbox';
    const id = 'SE-PM-' + gw; await seed(id);
    const r = await call('POST', '/payments/online/initiate', cust.uid, { session_id: id, gateway: gw, ...(mobile ? { mobile_number: mobile } : {}) });
    check(r.status === 200 && r.body.data.status === 'SUCCESS', `${gw} settles instantly in sandbox`);
    const s = (await db.collection('shopping_sessions').doc(id).get()).data();
    check(s.status === 'PAID' && s.payment_method === gw && s.paid_at, `${gw}: session is PAID with method and time recorded`);
  }

  process.env.PAYMENT_MODE = 'live';
  await seed('SE-PM-LIVE');
  const live = await call('POST', '/payments/online/initiate', cust.uid, { session_id: 'SE-PM-LIVE', gateway: 'CARD' });
  check(live.status === 400 && live.body.error.code === 'GATEWAY_NOT_ENABLED', 'card is refused outside sandbox mode');

  server.close();
  console.log(`\npaymentSandboxMethods: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
