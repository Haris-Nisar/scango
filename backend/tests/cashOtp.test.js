const { getSecret } = require('../src/config/secrets');
const http = require('http');
const app = require('../src/app');
const { db, auth } = require('../src/config/firebase');
const { SESSION_STATUS } = require('../src/constants/sessionStatus');
const { hashCashOtp, verifyCashOtp } = require('../src/utils/cryptoHelper');

/**
 * Automated Integration Test Suite for SG-033:
 * Cash OTP Generation Backend Endpoint (POST /api/v1/payments/cash/request-otp)
 */
async function runTests() {
  console.log('\n================================================================');
  console.log('🚀 RUNNING SG-033 CASH OTP GENERATION INTEGRATION TESTS');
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
    // 0. Setup Users
    const customerUserA = await auth.createUser({
      email: `cash_otp_cust_a_${Date.now()}@scango.pk`,
      password: 'Password123!',
      displayName: 'Cash Customer A',
    });
    const tokenCustomerA = customerUserA.uid;

    const customerUserB = await auth.createUser({
      email: `cash_otp_cust_b_${Date.now()}@scango.pk`,
      password: 'Password123!',
      displayName: 'Cash Customer B',
    });
    const tokenCustomerB = customerUserB.uid;

    const cashierUser = await auth.createUser({
      email: `cash_otp_cashier_${Date.now()}@scango.pk`,
      password: 'Password123!',
      displayName: 'Store Cashier',
    });
    await auth.setCustomUserClaims(cashierUser.uid, { role: 'CASHIER' });
    const tokenCashier = cashierUser.uid;

    // Helper to seed sessions
    async function seedSession(id, data = {}) {
      const base = {
        session_id: id,
        customer_uid: customerUserA.uid,
        status: SESSION_STATUS.PENDING_PAYMENT,
        is_locked: true,
        frozen_at: new Date().toISOString(),
        total_amount: 2450.00,
        subtotal: 2076.27,
        tax: 373.73,
        items: [
          {
            barcode: '8964000101114',
            name: 'Shan Biryani Masala 50g',
            price: 130,
            quantity: 2,
            total_price: 260,
          },
          {
            barcode: '8964001001017',
            name: 'Dalda Cooking Oil 1 Litre Pouch',
            price: 540,
            quantity: 4,
            total_price: 2160,
          },
        ],
        created_at: new Date().toISOString(),
      };
      await db.collection('shopping_sessions').doc(id).set({ ...base, ...data });
    }

    // TEST 1: Unauthenticated request rejected (401)
    console.log('[TEST 1] Unauthenticated request rejection');
    const res1 = await makeRequest('POST', '/payments/cash/request-otp', {
      session_id: 'SE-TEST-001',
    });
    assert(
      res1.status === 401 && res1.body.error?.code === 'AUTH_TOKEN_MISSING',
      'Rejects unauthenticated request with 401 AUTH_TOKEN_MISSING'
    );

    // TEST 2: RBAC Guard (403 for non-CUSTOMER role)
    console.log('\n[TEST 2] Role RBAC Guard');
    const res2 = await makeRequest(
      'POST',
      '/payments/cash/request-otp',
      { session_id: 'SE-TEST-001' },
      { Authorization: `Bearer ${tokenCashier}` }
    );
    assert(
      res2.status === 403 && res2.body.error?.code === 'FORBIDDEN_INSUFFICIENT_PERMISSIONS',
      'Rejects non-CUSTOMER role with 403 FORBIDDEN_INSUFFICIENT_PERMISSIONS'
    );

    // TEST 3: Validation checks
    console.log('\n[TEST 3] Input Validation & 404 Checks');
    const res3a = await makeRequest(
      'POST',
      '/payments/cash/request-otp',
      {},
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    assert(
      res3a.status === 400 && res3a.body.error?.code === 'VALIDATION_FAILED',
      'Rejects missing session_id with 400 VALIDATION_FAILED'
    );

    const res3b = await makeRequest(
      'POST',
      '/payments/cash/request-otp',
      { session_id: 'SE-DOESNOTEXIST-AU' },
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    assert(
      res3b.status === 404 && res3b.body.error?.code === 'SESSION_NOT_FOUND',
      'Returns 404 SESSION_NOT_FOUND for non-existent session'
    );

    // TEST 4: Customer ownership boundary
    console.log('\n[TEST 4] Cross-Customer Session Isolation');
    const sessionOwnerA = 'SE-CUSTA-001-AU';
    await seedSession(sessionOwnerA);

    const res4 = await makeRequest(
      'POST',
      '/payments/cash/request-otp',
      { session_id: sessionOwnerA },
      { Authorization: `Bearer ${tokenCustomerB}` }
    );
    assert(
      res4.status === 403 && res4.body.error?.code === 'FORBIDDEN_SESSION_ACCESS',
      'Rejects cross-customer request with 403 FORBIDDEN_SESSION_ACCESS'
    );

    // TEST 5: Cart Status & Freeze Guards
    console.log('\n[TEST 5] Cart Status & Freeze Verification (BR-03)');
    const sessionActiveUnfrozen = 'SE-UNFROZEN-AU';
    await seedSession(sessionActiveUnfrozen, {
      status: SESSION_STATUS.ACTIVE,
      is_locked: false,
    });

    const res5a = await makeRequest(
      'POST',
      '/payments/cash/request-otp',
      { session_id: sessionActiveUnfrozen },
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    assert(
      res5a.status === 400 && res5a.body.error?.code === 'CART_NOT_FROZEN',
      'Rejects unfrozen ACTIVE cart with 400 CART_NOT_FROZEN'
    );

    const sessionAlreadyPaid = 'SE-ALREADYPAID-AU';
    await seedSession(sessionAlreadyPaid, {
      status: SESSION_STATUS.PAID,
      paid_at: new Date().toISOString(),
    });

    const res5b = await makeRequest(
      'POST',
      '/payments/cash/request-otp',
      { session_id: sessionAlreadyPaid },
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    assert(
      res5b.status === 400 && res5b.body.error?.code === 'SESSION_ALREADY_PAID',
      'Rejects already PAID session with 400 SESSION_ALREADY_PAID'
    );

    const sessionEmpty = 'SE-EMPTYCART-AU';
    await seedSession(sessionEmpty, {
      items: [],
      total_amount: 0,
    });

    const res5c = await makeRequest(
      'POST',
      '/payments/cash/request-otp',
      { session_id: sessionEmpty },
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    assert(
      res5c.status === 400 && res5c.body.error?.code === 'CART_EMPTY',
      'Rejects empty cart with 400 CART_EMPTY'
    );

    // TEST 6: Successful Cash OTP Generation
    console.log('\n[TEST 6] Successful Cash OTP Generation');
    const validSessionId = 'SE-CASHPAY-001-AU';
    await seedSession(validSessionId, { total_amount: 2450.00 });

    const res6 = await makeRequest(
      'POST',
      '/payments/cash/request-otp',
      { session_id: validSessionId },
      { Authorization: `Bearer ${tokenCustomerA}` }
    );

    assert(res6.status === 200, 'Returns 200 OK on valid Cash OTP request');
    const data6 = res6.body.data;
    assert(data6.session_id === validSessionId, 'Response contains correct session_id');
    assert(
      /^\d{4}$/.test(data6.otp_code),
      `Generated OTP code is exactly 4 digits: [${data6.otp_code}]`
    );
    assert(data6.expires_in_seconds === 600, 'TTL is exactly 600 seconds (10 minutes)');
    assert(data6.total_payable === 2450.00, 'Total payable matches session total amount');
    assert(
      data6.instructions.includes(data6.otp_code),
      'Instructions clearly reference the generated 4-digit code'
    );
    const expiresAtDate = new Date(data6.expires_at);
    assert(
      !isNaN(expiresAtDate.getTime()) && expiresAtDate.getTime() > Date.now(),
      'expires_at is a valid future ISO timestamp'
    );

    // TEST 7: Security & Cryptographic Salted Storage in Firestore
    console.log('\n[TEST 7] Security & Cryptographic Salted Storage');
    const sessionSnap = await db.collection('shopping_sessions').doc(validSessionId).get();
    const sessionData = sessionSnap.data();

    assert(sessionData.cash_otp !== undefined, 'cash_otp object exists in session document');
    assert(
      typeof sessionData.cash_otp.otp_hash === 'string' &&
        sessionData.cash_otp.otp_hash.length === 64,
      'otp_hash is stored as 64-character SHA-256 hex string'
    );

    // Verify hash matches salt + plaintext code
    const salt = getSecret('CASH_OTP_SALT');
    const expectedHash = hashCashOtp(data6.otp_code, salt);
    assert(
      sessionData.cash_otp.otp_hash === expectedHash,
      'Stored hash exactly matches salted SHA-256 hash of plaintext OTP'
    );
    assert(
      verifyCashOtp(data6.otp_code, salt, sessionData.cash_otp.otp_hash),
      'verifyCashOtp utility confirms match using timing-safe comparison'
    );

    // CRITICAL SECURITY ASSERTION: Raw OTP must NEVER be saved in database
    const rawOtpInDb = JSON.stringify(sessionData).includes(data6.otp_code);
    assert(
      !rawOtpInDb,
      'CRITICAL SECURITY: Raw 4-digit OTP is NEVER persisted in Firestore session document'
    );
    assert(
      sessionData.payment_method_selected === 'CASH',
      'payment_method_selected is set to CASH'
    );
    assert(
      sessionData.cash_otp.attempts === 0 && sessionData.cash_otp.max_attempts === 3,
      'Attempts counter initialized to 0 with max_attempts: 3'
    );

    // TEST 8: Audit Logging Verification
    console.log('\n[TEST 8] Audit Log Verification');
    const auditLogsQuery = await db
      .collection('audit_logs')
      .where('session_id', '==', validSessionId)
      .where('action', '==', 'CASH_OTP_GENERATED')
      .get();

    assert(
      !auditLogsQuery.empty,
      'Audit log entry created with action CASH_OTP_GENERATED'
    );
    const auditEntry = auditLogsQuery.docs[0].data();
    assert(
      auditEntry.performed_by === tokenCustomerA,
      'Audit log records correct customer UID'
    );
    assert(
      !JSON.stringify(auditEntry).includes(data6.otp_code),
      'CRITICAL SECURITY: Raw 4-digit OTP is NEVER recorded in audit logs'
    );

    // TEST 9: Re-generation / Extension
    console.log('\n[TEST 9] OTP Regeneration & Reset');
    const res9 = await makeRequest(
      'POST',
      '/payments/cash/request-otp',
      { session_id: validSessionId },
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    assert(res9.status === 200, 'Regenerating OTP succeeds with 200 OK');
    const data9 = res9.body.data;
    assert(/^\d{4}$/.test(data9.otp_code), 'Regenerated OTP is a valid 4-digit numeric code');

    const updatedSessionSnap = await db.collection('shopping_sessions').doc(validSessionId).get();
    const updatedSessionData = updatedSessionSnap.data();
    assert(
      updatedSessionData.cash_otp.otp_hash === hashCashOtp(data9.otp_code, salt),
      'Session updated with new salted hash for regenerated OTP'
    );
  } catch (err) {
    console.error('Unexpected test error:', err);
    failed++;
  } finally {
    server.close();
  }

  console.log('\n================================================================');
  console.log(`📊 SG-033 TEST SUMMARY: Passed: ${passed} | Failed: ${failed}`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();