process.env.NODE_ENV = 'test';
process.env.USE_MOCK_DB = 'true';
const http = require('http');
const app = require('../src/app');
const { auth } = require('../src/config/firebase');

(async () => {
  let passed = 0, failed = 0;
  const assert = (c, m) => { if (c) { console.log(`  ✅ PASS: ${m}`); passed++; } else { console.error(`  ❌ FAIL: ${m}`); failed++; } };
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
  const user = async role => {
    const u = await auth.createUser({ email: `${role}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}@scango.pk` });
    await auth.setCustomUserClaims(u.uid, { role });
    return u.uid;
  };
  try {
    const admin = await user('ADMIN'), manager = await user('STORE_MANAGER'), cashier = await user('CASHIER');
    const made = await call('POST', '/manager/stations', manager, { name: 'Test Gate', type: 'GATE', location: 'Front' });
    const id = made.body.data.id;
    assert(made.status === 201, 'Manager can add a station');
    assert((await call('DELETE', `/manager/stations/${id}`, cashier)).status === 403, 'Cashier cannot delete a station');
    const del = await call('DELETE', `/manager/stations/${id}`, admin);
    assert(del.status === 200 && del.body.data.deleted === true, 'Admin can delete a station');
    const second = await call('POST', '/manager/stations', manager, { name: 'Mgr Gate', type: 'POS', location: 'Back' });
    assert((await call('DELETE', `/manager/stations/${second.body.data.id}`, manager)).status === 200, 'Store manager can delete a station');
    const list = await call('GET', '/manager/stations', admin);
    assert(!list.body.data.some(s => s.id === id), 'Deleted station no longer listed');
    assert((await call('DELETE', `/manager/stations/${id}`, admin)).status === 404, 'Deleting it again returns 404');
  } catch (e) { console.error(e); failed++; }
  server.close();
  console.log(`SUMMARY: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
