/**
 * Role Verification Middleware (requireRole) Integration Test (SG-010)
 */

const express = require('express');
const http = require('http');
const { verifyAuth } = require('../src/middlewares/auth.middleware');
const { requireRole } = require('../src/middlewares/role.middleware');
const { successResponse } = require('../src/utils/apiResponse');
const { auth } = require('../src/config/firebase');

async function runRoleMiddlewareTests() {
  console.log('[TEST] Starting requireRole Middleware Test Suite (SG-010)...');

  // Setup test accounts with roles in MockAuth
  await auth.setCustomUserClaims('usr_customer_salman', { role: 'CUSTOMER' });
  await auth.setCustomUserClaims('usr_staff_cashier', { role: 'CASHIER' });
  await auth.setCustomUserClaims('usr_staff_guard', { role: 'GATE_GUARD' });
  await auth.setCustomUserClaims('usr_staff_manager', { role: 'STORE_MANAGER' });

  // Create Express App
  const app = express();
  app.use(express.json());

  // 1. Unauthenticated invocation test route (missing verifyAuth)
  app.get('/test/unauth-guard', requireRole('STORE_MANAGER'), (req, res) => {
    return successResponse(res, { ok: true });
  });

  // 2. Cashier-only route
  app.get('/test/cashier-only', verifyAuth, requireRole('CASHIER'), (req, res) => {
    return successResponse(res, { message: 'Cashier workstation access granted', role: req.user.role });
  });

  // 3. Gate Guard route
  app.get('/test/guard-only', verifyAuth, requireRole('GATE_GUARD'), (req, res) => {
    return successResponse(res, { message: 'Exit gate access granted', role: req.user.role });
  });

  // 4. Staff-only route (Cashier OR Store Manager)
  app.get(
    '/test/staff-restricted',
    verifyAuth,
    requireRole(['CASHIER', 'STORE_MANAGER']),
    (req, res) => {
      return successResponse(res, { message: 'Station authorized', role: req.user.role });
    }
  );

  // 5. Customer-only route
  app.get('/test/customer-only', verifyAuth, requireRole('CUSTOMER'), (req, res) => {
    return successResponse(res, { message: 'Customer cart access granted', role: req.user.role });
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  console.log(`[TEST] Test server listening on ephemeral port: ${port}`);

  function makeRequest({ path, token = null }) {
    return new Promise((resolve, reject) => {
      const headers = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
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
    // Test 1: requireRole called without prior authentication
    console.log('[TEST] Test 1: Unauthenticated request directly hitting requireRole');
    const unauthRes = await makeRequest({ path: '/test/unauth-guard' });
    if (unauthRes.statusCode !== 401 || unauthRes.body.error?.code !== 'UNAUTHENTICATED') {
      throw new Error(`Expected 401 UNAUTHENTICATED but got ${unauthRes.statusCode}`);
    }
    console.log('✅ Test 1 PASSED: 401 UNAUTHENTICATED when req.user is absent');

    // Test 2: Customer attempts to access Cashier route
    console.log('[TEST] Test 2: Customer accessing Cashier-only route (/test/cashier-only)');
    const customerOnCashierRes = await makeRequest({
      path: '/test/cashier-only',
      token: 'usr_customer_salman',
    });
    if (
      customerOnCashierRes.statusCode !== 403 ||
      customerOnCashierRes.body.error?.code !== 'FORBIDDEN_INSUFFICIENT_PERMISSIONS'
    ) {
      throw new Error(
        `Expected 403 FORBIDDEN_INSUFFICIENT_PERMISSIONS but got ${customerOnCashierRes.statusCode}`
      );
    }
    console.log('✅ Test 2 PASSED: 403 FORBIDDEN for Customer accessing Cashier route');

    // Test 3: Cashier staff successfully accesses Cashier route
    console.log('[TEST] Test 3: Cashier accessing Cashier route (/test/cashier-only)');
    const cashierSuccessRes = await makeRequest({
      path: '/test/cashier-only',
      token: 'usr_staff_cashier',
    });
    if (cashierSuccessRes.statusCode !== 200 || !cashierSuccessRes.body.success) {
      throw new Error(`Expected 200 OK for Cashier but got ${cashierSuccessRes.statusCode}`);
    }
    console.log('✅ Test 3 PASSED: 200 OK for authorized Cashier role');

    // Test 4: Gate Guard staff accesses Guard route
    console.log('[TEST] Test 4: Gate Guard accessing Guard route (/test/guard-only)');
    const guardSuccessRes = await makeRequest({
      path: '/test/guard-only',
      token: 'usr_staff_guard',
    });
    if (guardSuccessRes.statusCode !== 200 || guardSuccessRes.body.data?.role !== 'GATE_GUARD') {
      throw new Error(`Expected 200 OK for Gate Guard but got ${guardSuccessRes.statusCode}`);
    }
    console.log('✅ Test 4 PASSED: 200 OK for authorized Gate Guard role');

    // Test 5: Multi-role allowance: [CASHIER, STORE_MANAGER]
    console.log('[TEST] Test 5: Multi-role route [CASHIER, STORE_MANAGER]');
    // Customer should be blocked (403)
    const multiBlockedRes = await makeRequest({
      path: '/test/staff-restricted',
      token: 'usr_customer_salman',
    });
    if (multiBlockedRes.statusCode !== 403) {
      throw new Error(`Expected 403 for Customer on multi-role route but got ${multiBlockedRes.statusCode}`);
    }

    // Cashier allowed (200)
    const multiCashierRes = await makeRequest({
      path: '/test/staff-restricted',
      token: 'usr_staff_cashier',
    });
    if (multiCashierRes.statusCode !== 200) {
      throw new Error(`Expected 200 for Cashier on multi-role route but got ${multiCashierRes.statusCode}`);
    }

    // Manager allowed (200)
    const multiManagerRes = await makeRequest({
      path: '/test/staff-restricted',
      token: 'usr_staff_manager',
    });
    if (multiManagerRes.statusCode !== 200) {
      throw new Error(`Expected 200 for Manager on multi-role route but got ${multiManagerRes.statusCode}`);
    }
    console.log('✅ Test 5 PASSED: Multi-role route correctly enforces array permissions');

    // Test 6: Customer route allows Customer
    console.log('[TEST] Test 6: Customer accessing Customer route (/test/customer-only)');
    const customerSuccessRes = await makeRequest({
      path: '/test/customer-only',
      token: 'usr_customer_salman',
    });
    if (customerSuccessRes.statusCode !== 200 || customerSuccessRes.body.data?.role !== 'CUSTOMER') {
      throw new Error(`Expected 200 OK for Customer but got ${customerSuccessRes.statusCode}`);
    }
    console.log('✅ Test 6 PASSED: 200 OK for authorized Customer role');

    console.log('\n🎉 ALL requireRole MIDDLEWARE TESTS PASSED SUCCESSFULLY!\n');
    server.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ requireRole TEST FAILED:', error.message);
    server.close();
    process.exit(1);
  }
}

runRoleMiddlewareTests();
