const http = require('http');
const app = require('../src/app');
const { auth } = require('../src/config/firebase');
const { isValidEan13, isLookupBarcode } = require('../src/utils/barcode');

async function run() {
  let passed = 0;
  let failed = 0;
  const assert = (cond, msg) => {
    if (cond) { console.log(`  ✅ PASS: ${msg}`); passed++; } else { console.error(`  ❌ FAIL: ${msg}`); failed++; }
  };

  console.log('\n--- EAN-13 barcode validation ---');
  assert(isValidEan13('8964009999999'), 'Valid EAN-13 check digit accepted');
  assert(isValidEan13('4006381333931'), 'Second valid EAN-13 accepted');
  assert(!isValidEan13('8964009999998'), 'Wrong check digit rejected');
  assert(!isValidEan13('12345678'), '8-digit code is not EAN-13');
  assert(isLookupBarcode('8964000101114'), 'Legacy seeded 13-digit code accepted for lookup');
  assert(!isLookupBarcode('12345678') && !isLookupBarcode('123456789012') && !isLookupBarcode('12345678901234'),
    '8, 12 and 14 digit codes rejected for lookup');

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const request = (method, path, body, token) => new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request({
      hostname: '127.0.0.1', port, path: `/api/v1${path}`, method,
      headers: {
        'Content-Type': 'application/json',
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    }, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => { let b; try { b = JSON.parse(data); } catch { b = data; } resolve({ status: res.statusCode, body: b }); });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });

  try {
    const lookup8 = await request('GET', '/products/12345678');
    assert(lookup8.status === 400 && lookup8.body.error?.code === 'VALIDATION_FAILED', 'Lookup of an 8-digit code returns 400');

    const mgr = await auth.createUser({ email: `ean_mgr_${Date.now()}@scango.pk` });
    await auth.setCustomUserClaims(mgr.uid, { role: 'STORE_MANAGER' });
    const product = { name: 'EAN Test Product', category: 'Grocery', unit_price: 100 };

    const badCreate = await request('POST', '/products', { ...product, barcode: '8964009999998' }, mgr.uid);
    assert(badCreate.status === 400 && badCreate.body.error?.code === 'VALIDATION_FAILED', 'Create rejects a bad EAN-13 check digit');

    const goodCreate = await request('POST', '/products', { ...product, barcode: '4006381333931' }, mgr.uid);
    assert(goodCreate.status === 201 || goodCreate.status === 200, `Create accepts a valid EAN-13 (status ${goodCreate.status})`);
  } finally {
    server.close();
  }

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed\n`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => { console.error('Test execution fatal error:', err); process.exit(1); });
