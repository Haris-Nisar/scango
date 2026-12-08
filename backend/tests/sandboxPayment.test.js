process.env.NODE_ENV = 'test';
process.env.USE_MOCK_DB = 'true';
const http = require('http');
const app = require('../src/app');
const { db, auth } = require('../src/config/firebase');
const { SESSION_STATUS } = require('../src/constants/sessionStatus');
const sandboxPaymentAdapter = require('../src/services/sandboxPaymentAdapter');

/**
 * Automated Integration Test Suite for SG-032:
 * Payment Gateway Simulation Adapter (Academic Sandbox Testing)
 */
async function runTests() {
  console.log('\n================================================================');
  console.log('🚀 RUNNING SG-032 PAYMENT GATEWAY SANDBOX ADAPTER INTEGRATION TESTS');
  console.log('================================================================\n');

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;
  console.log(`[TEST] Test server listening on ephemeral port: ${port}`);

  function makeRequest(method, path, body = null, headers = {}) {
    return new Promise((resolve, reject) => {
      const url = new URL(baseUrl + path);
      const reqHeaders = { 'Content-Type': 'application/json', ...headers };
      let reqBody = null;
      if (body) {
        reqBody = JSON.stringify(body);
        reqHeaders['Content-Length'] = Buffer.byteLength(reqBody);
      }

      const req = http.request(
        {
          hostname: url.hostname,
          port: url.port,
          path: url.pathname + url.search,
          method: method.toUpperCase(),
          headers: reqHeaders,
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => (data += chunk));
          res.on('end', () => {
            let parsed = null;
            try {
              parsed = JSON.parse(data);
            } catch {
              parsed = data;
            }
            resolve({ status: res.statusCode, body: parsed });
          });
        }
      );

      req.on('error', reject);
      if (reqBody) req.write(reqBody);
      req.end();
    });
  }

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  try {
    // 0. Test Magic Number Evaluation
    console.log('[SUITE 1] Testing Sandbox Magic Number Evaluator');
    assert(
      sandboxPaymentAdapter.evaluateMagicNumber('03221234567') === 'SUCCESS',
      'Normal number evaluates to SUCCESS'
    );
    assert(
      sandboxPaymentAdapter.evaluateMagicNumber('03220000999') === 'INSUFFICIENT_FUNDS',
      'Ending in 999 evaluates to INSUFFICIENT_FUNDS'
    );
    assert(
      sandboxPaymentAdapter.evaluateMagicNumber('0300-8888') === 'TIMEOUT',
      'Ending in 8888 evaluates to TIMEOUT'
    );
    assert(
      sandboxPaymentAdapter.evaluateMagicNumber('03457777777') === 'INVALID_PIN',
      'Ending in 777 evaluates to INVALID_PIN'
    );
    assert(
      sandboxPaymentAdapter.evaluateMagicNumber('03120000000') === 'USER_CANCELLED',
      'Ending in 0000 evaluates to USER_CANCELLED'
    );

    // Setup Test User and Tokens
    const customerUser = await auth.createUser({
      email: `sandbox_cust_${Date.now()}@scango.pk`,
      password: 'Password123!',
      displayName: 'Sandbox Test Customer',
    });
    const customerToken = customerUser.uid;

    const cashierUser = await auth.createUser({
      email: `sandbox_cashier_${Date.now()}@scango.pk`,
      password: 'Password123!',
      displayName: 'Sandbox Cashier',
    });
    await auth.setCustomUserClaims(cashierUser.uid, { role: 'CASHIER' });
    const cashierToken = cashierUser.uid;

    // Helper to create frozen session
    async function createFrozenSession(sessionId, amount = 1500) {
      await db.collection('shopping_sessions').doc(sessionId).set({
        session_id: sessionId,
        customer_uid: customerUser.uid,
        status: SESSION_STATUS.PENDING_PAYMENT,
        is_locked: true,
        frozen_at: new Date().toISOString(),
        total_amount: amount,
        subtotal: Math.round(amount / 1.18),
        tax: Math.round(amount - amount / 1.18),
        items: [
          {
            barcode: '8964001234567',
            name: 'Test Product',
            price: amount,
            quantity: 1,
            total_price: amount,
          },
        ],
        created_at: new Date().toISOString(),
      });
    }

    // 1. Test POST /api/v1/payments/sandbox/simulate-callback validation
    console.log('\n[SUITE 2] Testing Simulate Callback Endpoint Validation');
    const resNoTxn = await makeRequest('POST', '/payments/sandbox/simulate-callback', {
      outcome: 'SUCCESS',
    });
    assert(
      resNoTxn.status === 400 && resNoTxn.body.error.code === 'VALIDATION_FAILED',
      'Rejects simulate-callback request missing transaction_id with 400'
    );

    const resBadOutcome = await makeRequest('POST', '/payments/sandbox/simulate-callback', {
      transaction_id: 'TXN-FAKE-123',
      outcome: 'RANDOM_UNKNOWN_OUTCOME',
    });
    assert(
      resBadOutcome.status === 400 && resBadOutcome.body.error.code === 'INVALID_SIMULATION_OUTCOME',
      'Rejects unsupported simulation outcome with 400'
    );

    const resNotFound = await makeRequest('POST', '/payments/sandbox/simulate-callback', {
      transaction_id: 'TXN-NON-EXISTENT-999',
      outcome: 'SUCCESS',
    });
    assert(
      resNotFound.status === 404 && resNotFound.body.error.code === 'TRANSACTION_NOT_FOUND',
      'Returns 404 when simulating callback for non-existent transaction'
    );

    // 2. Test Simulate SUCCESS Callback
    console.log('\n[SUITE 3] Testing Simulate SUCCESS IPN Callback');
    const session1Id = `SE-${Date.now().toString().slice(-6)}-SB1`;
    await createFrozenSession(session1Id, 2500);

    // Initiate payment
    const initRes = await makeRequest(
      'POST',
      '/payments/online/initiate',
      {
        session_id: session1Id,
        gateway: 'JAZZCASH',
        mobile_number: '03001234567',
      },
      { Authorization: `Bearer ${customerToken}` }
    );
    assert(initRes.status === 200, 'Initiated online payment for session 1');
    const txn1Id = initRes.body.data.transaction_id;

    // Simulate callback with SUCCESS
    const simSuccessRes = await makeRequest('POST', '/payments/sandbox/simulate-callback', {
      transaction_id: txn1Id,
      outcome: 'SUCCESS',
      gateway_ref: 'GW-MOCK-REF-777',
    });
    assert(
      simSuccessRes.status === 200 && simSuccessRes.body.data.is_success === true,
      'Simulation endpoint returns 200 with is_success: true'
    );

    // Verify session updated to PAID
    const session1Snap = await db.collection('shopping_sessions').doc(session1Id).get();
    const session1Data = session1Snap.data();
    assert(
      session1Data.status === SESSION_STATUS.PAID &&
        session1Data.payment_method === 'JAZZCASH' &&
        session1Data.gateway_ref === 'GW-MOCK-REF-777',
      'Session transitioned to PAID with gateway_ref in Firestore'
    );

    // 3. Test Simulate FAILURE Callback (e.g. INSUFFICIENT_FUNDS)
    console.log('\n[SUITE 4] Testing Simulate FAILURE IPN Callback');
    const session2Id = `SE-${Date.now().toString().slice(-6)}-SB2`;
    await createFrozenSession(session2Id, 1800);

    const init2Res = await makeRequest(
      'POST',
      '/payments/online/initiate',
      {
        session_id: session2Id,
        gateway: 'EASYPAISA',
        mobile_number: '03451234567',
      },
      { Authorization: `Bearer ${customerToken}` }
    );
    const txn2Id = init2Res.body.data.transaction_id;

    const simFailRes = await makeRequest('POST', '/payments/sandbox/simulate-callback', {
      transaction_id: txn2Id,
      outcome: 'INSUFFICIENT_FUNDS',
    });
    assert(
      simFailRes.status === 200 && simFailRes.body.data.is_success === false,
      'Simulation endpoint returns 200 with is_success: false for INSUFFICIENT_FUNDS'
    );

    const session2Snap = await db.collection('shopping_sessions').doc(session2Id).get();
    assert(
      session2Snap.data().status === SESSION_STATUS.PENDING_PAYMENT,
      'Session remains in PENDING_PAYMENT after failed transaction simulation'
    );
    const txn2Snap = await db.collection('transactions').doc(txn2Id).get();
    assert(
      txn2Snap.data().status === 'FAILED' &&
        txn2Snap.data().error_message.includes('insufficient funds'),
      'Transaction record marked as FAILED with descriptive error message'
    );

    // 4. Test POST /api/v1/payments/sandbox/instant-pay
    console.log('\n[SUITE 5] Testing Instant Pay Sandbox Endpoint');
    const session3Id = `SE-${Date.now().toString().slice(-6)}-SB3`;
    await createFrozenSession(session3Id, 3200);

    // 4a. Auth guard: Unauthenticated request rejected with 401
    const unauthRes = await makeRequest('POST', '/payments/sandbox/instant-pay', {
      session_id: session3Id,
      gateway: 'JAZZCASH',
    });
    assert(unauthRes.status === 401, 'Unauthenticated instant-pay rejected with 401');

    // 4b. Role guard: Cashier role rejected with 403
    const cashierRes = await makeRequest(
      'POST',
      '/payments/sandbox/instant-pay',
      { session_id: session3Id, gateway: 'JAZZCASH' },
      { Authorization: `Bearer ${cashierToken}` }
    );
    assert(cashierRes.status === 403, 'Non-customer role rejected with 403');

    // 4c. Successful Instant Pay (One-step atomic initiation and settlement)
    const instantSuccessRes = await makeRequest(
      'POST',
      '/payments/sandbox/instant-pay',
      {
        session_id: session3Id,
        gateway: 'JAZZCASH',
        mobile_number: '03221234567',
      },
      { Authorization: `Bearer ${customerToken}` }
    );
    assert(
      instantSuccessRes.status === 200 &&
        instantSuccessRes.body.data.success === true &&
        instantSuccessRes.body.data.session_status === SESSION_STATUS.PAID,
      'Instant pay succeeds atomically and reports session_status: PAID'
    );

    const session3Snap = await db.collection('shopping_sessions').doc(session3Id).get();
    assert(
      session3Snap.data().status === SESSION_STATUS.PAID &&
        session3Snap.data().payment_method === 'JAZZCASH',
      'Firestore session 3 atomically settled to PAID'
    );

    // 4d. Instant Pay with Magic Failure Number (e.g. 03220000999 -> INSUFFICIENT_FUNDS)
    const session4Id = `SE-${Date.now().toString().slice(-6)}-SB4`;
    await createFrozenSession(session4Id, 850);

    const instantFailRes = await makeRequest(
      'POST',
      '/payments/sandbox/instant-pay',
      {
        session_id: session4Id,
        gateway: 'EASYPAISA',
        mobile_number: '03450000999',
      },
      { Authorization: `Bearer ${customerToken}` }
    );
    assert(
      instantFailRes.status === 200 &&
        instantFailRes.body.data.success === false &&
        instantFailRes.body.data.outcome === 'INSUFFICIENT_FUNDS',
      'Instant pay with magic 999 number deterministically simulates INSUFFICIENT_FUNDS'
    );

    // 4e. Rejection on already paid session
    const replayRes = await makeRequest(
      'POST',
      '/payments/sandbox/instant-pay',
      {
        session_id: session3Id,
        gateway: 'JAZZCASH',
      },
      { Authorization: `Bearer ${customerToken}` }
    );
    assert(
      replayRes.status === 400 && replayRes.body.error.code === 'SESSION_ALREADY_PAID',
      'Instant pay on already-paid session is rejected with 400 SESSION_ALREADY_PAID'
    );
  } catch (err) {
    console.error('Unexpected test error:', err);
    failed++;
  } finally {
    server.close();
  }

  console.log('\n================================================================');
  console.log(`📊 SG-032 TEST SUMMARY: Passed: ${passed} | Failed: ${failed}`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();