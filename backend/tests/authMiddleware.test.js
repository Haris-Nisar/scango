/**
 * Firebase ID Token Verification Middleware Unit & Integration Test (SG-009)
 */

const express = require('express');
const http = require('http');
const { verifyAuth } = require('../src/middlewares/auth.middleware');
const { successResponse } = require('../src/utils/apiResponse');
const { auth } = require('../src/config/firebase');

async function runAuthMiddlewareTests() {
  console.log('[TEST] Starting verifyAuth Middleware Test Suite (SG-009)...');

  // Create test express app
  const app = express();
  app.use(express.json());

  // Protected test route
  app.get('/api/v1/test/protected', verifyAuth, (req, res) => {
    return successResponse(res, {
      message: 'Access granted',
      user: {
        uid: req.user.uid,
        email: req.user.email,
        role: req.user.role,
      },
    });
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  console.log(`[TEST] Test server listening on ephemeral port: ${port}`);

  function makeRequest({ path, authHeader = null }) {
    return new Promise((resolve, reject) => {
      const headers = {
        'Content-Type': 'application/json',
      };
      if (authHeader !== null) {
        headers['Authorization'] = authHeader;
      }

      const options = {
        hostname: '127.0.0.1',
        port: port,
        path: path,
        method: 'GET',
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
      req.end();
    });
  }

  try {
    // 1. Missing Authorization Header
    console.log('[TEST] Test 1: Request with missing Authorization header');
    const missingRes = await makeRequest({
      path: '/api/v1/test/protected',
      authHeader: null,
    });

    if (missingRes.statusCode !== 401 || missingRes.body.error?.code !== 'AUTH_TOKEN_MISSING') {
      throw new Error(`Expected 401 AUTH_TOKEN_MISSING but got ${missingRes.statusCode} (${JSON.stringify(missingRes.body)})`);
    }
    console.log('✅ Test 1 PASSED: 401 AUTH_TOKEN_MISSING on absent header');

    // 2. Malformed Header (No Bearer prefix)
    console.log('[TEST] Test 2: Request with malformed header (Basic instead of Bearer)');
    const malformedRes = await makeRequest({
      path: '/api/v1/test/protected',
      authHeader: 'Basic invalid_format_token_123',
    });

    if (malformedRes.statusCode !== 401 || malformedRes.body.error?.code !== 'AUTH_TOKEN_MALFORMED') {
      throw new Error(`Expected 401 AUTH_TOKEN_MALFORMED but got ${malformedRes.statusCode}`);
    }
    console.log('✅ Test 2 PASSED: 401 AUTH_TOKEN_MALFORMED on malformed Authorization header');

    // 3. Invalid Token
    console.log('[TEST] Test 3: Request with invalid token');
    const invalidRes = await makeRequest({
      path: '/api/v1/test/protected',
      authHeader: 'Bearer invalid_token',
    });

    if (invalidRes.statusCode !== 401 || invalidRes.body.error?.code !== 'AUTH_TOKEN_INVALID') {
      throw new Error(`Expected 401 AUTH_TOKEN_INVALID but got ${invalidRes.statusCode}`);
    }
    console.log('✅ Test 3 PASSED: 401 AUTH_TOKEN_INVALID on invalid token');

    // 4. Expired Token
    console.log('[TEST] Test 4: Request with expired token');
    const expiredRes = await makeRequest({
      path: '/api/v1/test/protected',
      authHeader: 'Bearer expired_token',
    });

    if (expiredRes.statusCode !== 401 || expiredRes.body.error?.code !== 'AUTH_TOKEN_EXPIRED') {
      throw new Error(`Expected 401 AUTH_TOKEN_EXPIRED but got ${expiredRes.statusCode}`);
    }
    console.log('✅ Test 4 PASSED: 401 AUTH_TOKEN_EXPIRED on expired token');

    // 5. Valid Customer Token
    console.log('[TEST] Test 5: Request with valid Customer token');
    const validCustomerRes = await makeRequest({
      path: '/api/v1/test/protected',
      authHeader: 'Bearer test_usr_salman_101',
    });

    if (validCustomerRes.statusCode !== 200 || !validCustomerRes.body.success) {
      throw new Error(`Expected 200 OK for valid customer but got ${validCustomerRes.statusCode}`);
    }
    if (validCustomerRes.body.data.user.role !== 'CUSTOMER') {
      throw new Error(`Expected CUSTOMER role on req.user but got ${validCustomerRes.body.data.user.role}`);
    }
    console.log('✅ Test 5 PASSED: 200 OK with authenticated user attached (Role: CUSTOMER)');

    // 6. Valid Staff Token (Cashier)
    console.log('[TEST] Test 6: Request with valid Cashier staff token');
    await auth.setCustomUserClaims('staff_cashier_01', { role: 'CASHIER' });
    const validCashierRes = await makeRequest({
      path: '/api/v1/test/protected',
      authHeader: 'Bearer staff_cashier_01',
    });

    if (validCashierRes.statusCode !== 200 || validCashierRes.body.data.user.role !== 'CASHIER') {
      throw new Error(`Expected 200 and CASHIER role but got ${validCashierRes.statusCode}`);
    }
    console.log('✅ Test 6 PASSED: 200 OK with staff claims attached (Role: CASHIER)');

    console.log('\n🎉 ALL verifyAuth MIDDLEWARE TESTS PASSED SUCCESSFULLY!\n');
    server.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ verifyAuth TEST FAILED:', error.message);
    server.close();
    process.exit(1);
  }
}

runAuthMiddlewareTests();
