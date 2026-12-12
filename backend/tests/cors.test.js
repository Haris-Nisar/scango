const assert = require('node:assert/strict');
const http = require('http');
const { isOriginAllowed, parseOrigins } = require('../src/config/cors');

const saved = { NODE_ENV: process.env.NODE_ENV, CORS_ORIGINS: process.env.CORS_ORIGINS, ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS };
function restore() {
  for (const [k, v] of Object.entries(saved)) {
    if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
}

(async () => {
  try {
    delete process.env.ALLOWED_ORIGINS;
    assert.deepEqual(parseOrigins(' https://a.com/ , *, ,https://b.com'), ['https://a.com', 'https://b.com']);
    console.log('✅ Test 1 PASSED: CORS_ORIGINS parsed, wildcard ignored');

    process.env.NODE_ENV = 'production';
    process.env.CORS_ORIGINS = 'https://terminals.example.com';
    assert.equal(isOriginAllowed('https://terminals.example.com'), true);
    assert.equal(isOriginAllowed('https://evil.example.com'), false);
    assert.equal(isOriginAllowed('http://localhost:5173'), false);
    assert.equal(isOriginAllowed(undefined), true);
    console.log('✅ Test 2 PASSED: production allows only listed origins (and no-Origin clients)');

    process.env.NODE_ENV = 'test';
    assert.equal(isOriginAllowed('http://localhost:5173'), true);
    assert.equal(isOriginAllowed('http://127.0.0.1:3000'), true);
    assert.equal(isOriginAllowed('https://evil.example.com'), false);
    console.log('✅ Test 3 PASSED: test/development also allow localhost');

    const app = require('../src/app');
    const server = app.listen(0);
    const port = server.address().port;
    const get = origin => new Promise((resolve, reject) => {
      http.get({ port, path: '/api/v1/health', headers: { Origin: origin } }, res => { res.resume(); resolve(res.headers); }).on('error', reject);
    });
    const ok = await get('http://localhost:5173');
    assert.equal(ok['access-control-allow-origin'], 'http://localhost:5173');
    const bad = await get('https://evil.example.com');
    assert.equal(bad['access-control-allow-origin'], undefined);
    server.close();
    console.log('✅ Test 4 PASSED: app sends ACAO only for allowed origins');
    console.log('🎉 ALL CORS TESTS PASSED SUCCESSFULLY!');
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  } finally {
    restore();
  }
})();
