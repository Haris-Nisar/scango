/**
 * Health Check & Error Handling Automated Verification Script
 */

const http = require('http');
const app = require('../src/app');

async function runTests() {
  console.log('[TEST] Starting Scan&Go Backend Health Check Test...');

  // Start server on dynamic port
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  console.log(`[TEST] Test server listening on ephemeral port: ${port}`);

  function makeRequest(path) {
    return new Promise((resolve, reject) => {
      const options = {
        hostname: '127.0.0.1',
        port: port,
        path: path,
        method: 'GET',
      };

      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            resolve({ statusCode: res.statusCode, body: parsed });
          } catch (e) {
            resolve({ statusCode: res.statusCode, body: data });
          }
        });
      });

      req.on('error', (err) => reject(err));
      req.end();
    });
  }

  try {
    // Test 1: GET /api/v1/health
    console.log('[TEST] Test 1: Requesting GET /api/v1/health');
    const healthRes = await makeRequest('/api/v1/health');
    console.log('[TEST] Health Response Status:', healthRes.statusCode);
    console.log('[TEST] Health Response Body:', JSON.stringify(healthRes.body));

    if (healthRes.statusCode !== 200) {
      throw new Error(`Expected status 200 but received ${healthRes.statusCode}`);
    }
    if (!healthRes.body.success || healthRes.body.data.status !== 'healthy') {
      throw new Error('Health check payload invalid or status is not "healthy"');
    }
    console.log('✅ Test 1 PASSED: /api/v1/health returned 200 and healthy status');

    // Test 2: GET /api/v1/unknown-route (404 Not Found)
    console.log('[TEST] Test 2: Requesting GET /api/v1/unknown-route (404 check)');
    const notFoundRes = await makeRequest('/api/v1/unknown-route');
    console.log('[TEST] 404 Response Status:', notFoundRes.statusCode);

    if (notFoundRes.statusCode !== 404) {
      throw new Error(`Expected status 404 but received ${notFoundRes.statusCode}`);
    }
    if (notFoundRes.body.success !== false || notFoundRes.body.error.code !== 'RESOURCE_NOT_FOUND') {
      throw new Error('404 error payload does not match standardized error format');
    }
    console.log('✅ Test 2 PASSED: 404 correctly formatted with code RESOURCE_NOT_FOUND');

    console.log('\n🎉 ALL HEALTH & ROUTING TESTS PASSED SUCCESSFULLY!\n');
    server.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ TEST FAILED:', error.message);
    server.close();
    process.exit(1);
  }
}

runTests();
