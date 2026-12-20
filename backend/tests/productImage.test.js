process.env.NODE_ENV = 'test';
process.env.USE_MOCK_DB = 'true';
const http = require('http');
const fs = require('fs');
const path = require('path');
const app = require('../src/app');
const { auth } = require('../src/config/firebase');

(async () => {
  let passed = 0, failed = 0;
  const check = (c, m) => { if (c) { console.log(`  ✅ PASS: ${m}`); passed++; } else { console.error(`  ❌ FAIL: ${m}`); failed++; } };
  const server = http.createServer(app);
  await new Promise(r => server.listen(0, r));
  const call = (method, p, token, body, headers = {}) => new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = http.request({ hostname: '127.0.0.1', port: server.address().port, path: p, method,
      headers: { 'Content-Type': 'application/json', ...headers, ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}) } }, res => {
      const chunks = []; res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, raw: Buffer.concat(chunks) }));
    });
    req.on('error', reject); if (data) req.write(data); req.end();
  });
  const u = await auth.createUser({ email: `mgr_${Date.now()}@scango.pk` });
  await auth.setCustomUserClaims(u.uid, { role: 'STORE_MANAGER' });

  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  const up = await call('POST', '/api/v1/products/upload-image', u.uid, { image_base64: png },
    { Host: 'api.example.com', 'X-Forwarded-Proto': 'https' });
  const body = JSON.parse(up.raw.toString() || '{}');
  check(up.status === 201, 'upload returns 201');
  check((body.data?.image_url || '').startsWith('https://api.example.com/uploads/products/'), 'image URL uses https for a public host');

  fs.rmSync(path.join(__dirname, '../public/uploads/products', body.data.filename), { force: true });
  const get = await call('GET', '/uploads/products/' + body.data.filename);
  check(get.status === 200 && /image\/png/.test(get.headers['content-type']), 'image still served after the disk file is gone');
  const missing = await call('GET', '/uploads/products/nope.png');
  check(missing.status === 404, 'unknown image returns 404');

  server.close();
  console.log(`\nproductImage: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
