/**
 * Authentication & User Profile Registration Integration Test
 */

const http = require('http');
const app = require('../src/app');

async function runAuthTests() {
  console.log('[TEST] Starting User Registration & Auth Profile Test...');

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  console.log(`[TEST] Test server listening on ephemeral port: ${port}`);

  function makeRequest({ path, method = 'GET', body = null, token = 'test_usr_salman_101' }) {
    return new Promise((resolve, reject) => {
      const payloadString = body ? JSON.stringify(body) : null;
      const headers = {
        'Content-Type': 'application/json',
      };
      if (token) headers.Authorization = 'Bearer ' + token;
      if (payloadString) {
        headers['Content-Length'] = Buffer.byteLength(payloadString);
      }

      const options = {
        hostname: '127.0.0.1',
        port: port,
        path: path,
        method: method,
        headers: headers,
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
      if (payloadString) {
        req.write(payloadString);
      }
      req.end();
    });
  }

  try {
    const assert = require('node:assert/strict');
    const profilePath = '/api/v1/auth/profile/test_usr_salman_101';
    assert.equal((await makeRequest({ path: profilePath, token: null })).statusCode, 401);
    assert.equal((await makeRequest({ path: profilePath, token: 'another_customer' })).statusCode, 403);
    assert.equal((await makeRequest({ path: '/api/v1/auth/register-profile', method: 'POST',
      body: { uid: 'another_customer' } })).statusCode, 403);

    // Test 1: Validation failure on missing required fields
    console.log('[TEST] Test 1: POST /api/v1/auth/register-profile with invalid email & missing uid');
    const invalidRes = await makeRequest({
      path: '/api/v1/auth/register-profile',
      method: 'POST',
      body: {
        full_name: 'Test',
        email: 'invalid-email',
      },
    });

    if (invalidRes.statusCode !== 400 || invalidRes.body.error.code !== 'VALIDATION_FAILED') {
      throw new Error(`Expected 400 VALIDATION_FAILED but received ${invalidRes.statusCode}`);
    }
    console.log('✅ Test 1 PASSED: 400 VALIDATION_FAILED on invalid input');

    // Test 2: Role escalation prevention (attempting to register as STORE_MANAGER)
    console.log('[TEST] Test 2: POST /api/v1/auth/register-profile with unauthorized role STORE_MANAGER');
    const roleEscalationRes = await makeRequest({
      path: '/api/v1/auth/register-profile',
      method: 'POST',
      body: {
        uid: 'test_usr_salman_101',
        full_name: 'Attacker',
        email: 'attacker@example.com',
        role: 'STORE_MANAGER',
      },
    });

    if (roleEscalationRes.statusCode !== 400) {
      throw new Error(`Expected 400 for role escalation but received ${roleEscalationRes.statusCode}`);
    }
    console.log('✅ Test 2 PASSED: 400 on unauthorized role assignment');

    // Test 3: Valid Customer profile registration
    console.log('[TEST] Test 3: POST /api/v1/auth/register-profile with valid customer data');
    const validCustomer = {
      uid: 'test_usr_salman_101',
      full_name: 'Salman Ahmad',
      email: 'salman.ahmad@example.com',
      phone: '03154630125',
    };

    const registerRes = await makeRequest({
      path: '/api/v1/auth/register-profile',
      method: 'POST',
      body: validCustomer,
    });

    if (registerRes.statusCode !== 201 && registerRes.statusCode !== 200) {
      throw new Error(`Expected 201 Created or 200 OK but received ${registerRes.statusCode}`);
    }
    if (!registerRes.body.success || registerRes.body.data.profile.role !== 'CUSTOMER') {
      throw new Error('Registration response missing profile or role is not CUSTOMER');
    }
    console.log('✅ Test 3 PASSED: Customer profile registered with role CUSTOMER');

    // Test 4: Retrieve profile by UID
    console.log('[TEST] Test 4: GET /api/v1/auth/profile/test_usr_salman_101');
    const getProfileRes = await makeRequest({
      path: '/api/v1/auth/profile/test_usr_salman_101',
      method: 'GET',
    });

    if (getProfileRes.statusCode !== 200 || getProfileRes.body.data.profile.uid !== 'test_usr_salman_101') {
      throw new Error(`Expected 200 profile response but received ${getProfileRes.statusCode}`);
    }
    console.log('✅ Test 4 PASSED: Retrieved profile successfully by UID');

    // Test 5: 404 for non-existent profile
    console.log('[TEST] Test 5: GET /api/v1/auth/profile/nonexistent_uid_999');
    const notFoundRes = await makeRequest({
      path: '/api/v1/auth/profile/nonexistent_uid_999',
      token: 'nonexistent_uid_999',
      method: 'GET',
    });

    if (notFoundRes.statusCode !== 404 || notFoundRes.body.error.code !== 'USER_NOT_FOUND') {
      throw new Error(`Expected 404 USER_NOT_FOUND but received ${notFoundRes.statusCode}`);
    }
    console.log('✅ Test 5 PASSED: 404 returned for nonexistent profile');

    console.log('\n🎉 ALL AUTHENTICATION PROFILE TESTS PASSED SUCCESSFULLY!\n');
    server.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ AUTH TEST FAILED:', error.message);
    server.close();
    process.exit(1);
  }
}

runAuthTests();
