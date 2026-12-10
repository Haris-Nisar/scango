/**
 * Start Shopping Session & Exclusivity Integration Test Suite (SG-018)
 * Verifies POST /api/v1/sessions/start, GET /api/v1/sessions/active, and GET /api/v1/sessions/:id
 */

const http = require('http');
const app = require('../src/app');
const { auth, db } = require('../src/config/firebase');

async function runSessionStartTests() {
  console.log('\n================================================================');
  console.log('Starting Shopping Session Initiation Test Suite (SG-018)...');
  console.log('================================================================\n');

  // Setup staff custom claims
  await auth.setCustomUserClaims('staff_mgr_01', { role: 'STORE_MANAGER' });
  await auth.setCustomUserClaims('staff_cashier_01', { role: 'CASHIER' });
  await auth.setCustomUserClaims('cust_salman_101', { role: 'CUSTOMER' });
  await auth.setCustomUserClaims('cust_other_202', { role: 'CUSTOMER' });
  await auth.setCustomUserClaims('cust_empty_999', { role: 'CUSTOMER' });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  console.log(`[TEST] Test server listening on ephemeral port: ${port}`);

  function makeRequest({ path, method = 'GET', authHeader = null, body = null }) {
    return new Promise((resolve, reject) => {
      const headers = {
        'Content-Type': 'application/json',
      };
      if (authHeader) {
        headers['Authorization'] = authHeader;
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

      if (body) {
        req.write(JSON.stringify(body));
      }
      req.end();
    });
  }

  try {
    let createdSessionId = null;

    // -------------------------------------------------------------
    // Test 1: Unauthenticated request rejected with 401
    // -------------------------------------------------------------
    console.log('[TEST] Test 1: POST /api/v1/sessions/start without Authorization header');
    const resNoAuth = await makeRequest({
      path: '/api/v1/sessions/start',
      method: 'POST',
      body: {},
    });

    if (resNoAuth.statusCode !== 401 || resNoAuth.body.error?.code !== 'AUTH_TOKEN_MISSING') {
      throw new Error(`Expected 401 AUTH_TOKEN_MISSING, got ${resNoAuth.statusCode}`);
    }
    console.log('✅ Test 1 PASSED: Unauthenticated session start rejected with 401.');

    // -------------------------------------------------------------
    // Test 2: Valid customer initializes session (201 Created)
    // -------------------------------------------------------------
    console.log('[TEST] Test 2: POST /api/v1/sessions/start with valid customer Bearer token');
    const resStart = await makeRequest({
      path: '/api/v1/sessions/start',
      method: 'POST',
      authHeader: 'Bearer cust_salman_101',
      body: { store_id: 'store_isb_f7' },
    });

    if (resStart.statusCode !== 201 || !resStart.body.success) {
      throw new Error(`Test 2 failed: ${JSON.stringify(resStart.body)}`);
    }

    const session = resStart.body.data.session;
    createdSessionId = session.session_id;

    // Verify Session ID format SE-XXXXXX-AU
    const sessionIdRegex = /^SE-\d{6}-AU$/;
    if (!sessionIdRegex.test(session.session_id)) {
      throw new Error(`Invalid Session ID format: "${session.session_id}". Expected six uppercase letters.`);
    }

    // Verify Canonical Schema
    if (session.status !== 'ACTIVE') {
      throw new Error(`Expected status ACTIVE, got ${session.status}`);
    }
    if (session.customer_uid !== 'cust_salman_101') {
      throw new Error(`Expected customer_uid cust_salman_101, got ${session.customer_uid}`);
    }
    if (session.subtotal !== 0 || session.tax_amount !== 0 || session.total_amount !== 0) {
      throw new Error('Initial session math must be zero');
    }
    if (!Array.isArray(session.items) || session.items.length !== 0) {
      throw new Error('Initial items must be empty array');
    }
    if (session.currency !== 'PKR') {
      throw new Error('Currency must be PKR');
    }
    if (session.is_locked !== false) {
      throw new Error('Initial session must not be locked');
    }

    console.log(`✅ Test 2 PASSED: Initialized session [${session.session_id}] with valid canonical schema.`);

    // -------------------------------------------------------------
    // Test 3: Session Exclusivity - duplicate active session rejected (409 Conflict)
    // -------------------------------------------------------------
    console.log('[TEST] Test 3: Attempting concurrent session start for same customer');
    const resConflict = await makeRequest({
      path: '/api/v1/sessions/start',
      method: 'POST',
      authHeader: 'Bearer cust_salman_101',
      body: { store_id: 'store_isb_f7' },
    });

    if (resConflict.statusCode !== 409 || resConflict.body.error?.code !== 'ACTIVE_SESSION_EXISTS') {
      throw new Error(`Expected 409 ACTIVE_SESSION_EXISTS, got ${resConflict.statusCode} (${JSON.stringify(resConflict.body)})`);
    }
    if (resConflict.body.error.details.session_id !== createdSessionId) {
      throw new Error(`Expected conflicting session details to reference ${createdSessionId}`);
    }
    console.log('✅ Test 3 PASSED: 409 ACTIVE_SESSION_EXISTS strictly enforced on duplicate session.');

    // -------------------------------------------------------------
    // Test 4: GET /api/v1/sessions/active returns ongoing session
    // -------------------------------------------------------------
    console.log('[TEST] Test 4: GET /api/v1/sessions/active for customer with active session');
    const resActive = await makeRequest({
      path: '/api/v1/sessions/active',
      method: 'GET',
      authHeader: 'Bearer cust_salman_101',
    });

    if (resActive.statusCode !== 200 || !resActive.body.data.has_active_session) {
      throw new Error(`Test 4 failed: ${JSON.stringify(resActive.body)}`);
    }
    if (resActive.body.data.session.session_id !== createdSessionId) {
      throw new Error(`Expected session_id ${createdSessionId}`);
    }
    console.log(`✅ Test 4 PASSED: Retrieved ongoing active session [${createdSessionId}].`);

    // -------------------------------------------------------------
    // Test 5: GET /api/v1/sessions/active for customer with NO active session
    // -------------------------------------------------------------
    console.log('[TEST] Test 5: GET /api/v1/sessions/active for customer with NO active session');
    const resNoActive = await makeRequest({
      path: '/api/v1/sessions/active',
      method: 'GET',
      authHeader: 'Bearer cust_empty_999',
    });

    if (resNoActive.statusCode !== 200 || resNoActive.body.data.has_active_session !== false || resNoActive.body.data.session !== null) {
      throw new Error(`Expected has_active_session: false, got ${JSON.stringify(resNoActive.body)}`);
    }
    console.log('✅ Test 5 PASSED: Returned has_active_session: false for shopper without session.');

    // -------------------------------------------------------------
    // Test 6: GET /api/v1/sessions/:id - Customer views their own session
    // -------------------------------------------------------------
    console.log(`[TEST] Test 6: GET /api/v1/sessions/${createdSessionId} (own session lookup)`);
    const resOwn = await makeRequest({
      path: `/api/v1/sessions/${createdSessionId}`,
      method: 'GET',
      authHeader: 'Bearer cust_salman_101',
    });

    if (resOwn.statusCode !== 200 || resOwn.body.data.session.session_id !== createdSessionId) {
      throw new Error(`Test 6 failed: ${JSON.stringify(resOwn.body)}`);
    }
    console.log('✅ Test 6 PASSED: Customer retrieved their own session by ID.');

    // -------------------------------------------------------------
    // Test 7: GET /api/v1/sessions/:id - Cross-customer isolation (403 Forbidden)
    // -------------------------------------------------------------
    console.log(`[TEST] Test 7: Another customer accesses foreign session (cross-customer isolation)`);
    const resForeign = await makeRequest({
      path: `/api/v1/sessions/${createdSessionId}`,
      method: 'GET',
      authHeader: 'Bearer cust_other_202',
    });

    if (resForeign.statusCode !== 403 || resForeign.body.error?.code !== 'FORBIDDEN') {
      throw new Error(`Expected 403 FORBIDDEN, got ${resForeign.statusCode} (${JSON.stringify(resForeign.body)})`);
    }
    console.log('✅ Test 7 PASSED: 403 FORBIDDEN enforced on cross-customer session access.');

    // -------------------------------------------------------------
    // Test 8: Staff (CASHIER & STORE_MANAGER) can view any customer's session
    // -------------------------------------------------------------
    console.log(`[TEST] Test 8: Staff Cashier accesses customer session`);
    const resCashier = await makeRequest({
      path: `/api/v1/sessions/${createdSessionId}`,
      method: 'GET',
      authHeader: 'Bearer staff_cashier_01',
    });

    if (resCashier.statusCode !== 200 || resCashier.body.data.session.session_id !== createdSessionId) {
      throw new Error(`Cashier access failed: ${JSON.stringify(resCashier.body)}`);
    }
    console.log('✅ Test 8 PASSED: Staff member successfully accessed session for cashier operations.');

    // -------------------------------------------------------------
    // Test 9: Non-existent session returns 404
    // -------------------------------------------------------------
    console.log('[TEST] Test 9: GET /api/v1/sessions/SE-999999-AU (non-existent ID)');
    const resNotFound = await makeRequest({
      path: '/api/v1/sessions/SE-999999-AU',
      method: 'GET',
      authHeader: 'Bearer staff_mgr_01',
    });

    if (resNotFound.statusCode !== 404 || resNotFound.body.error?.code !== 'SESSION_NOT_FOUND') {
      throw new Error(`Expected 404 SESSION_NOT_FOUND, got ${resNotFound.statusCode}`);
    }
    console.log('✅ Test 9 PASSED: 404 SESSION_NOT_FOUND returned for unknown session.');

    console.log('\n================================================================');
    console.log('🎉 ALL SHOPPING SESSION INITIATION TESTS PASSED! (SG-018)');
    console.log('================================================================\n');
  } finally {
    server.close();
  }
}

if (require.main === module) {
  runSessionStartTests().catch((err) => {
    console.error('❌ Test suite failed:', err);
    process.exit(1);
  });
}

module.exports = { runSessionStartTests };
