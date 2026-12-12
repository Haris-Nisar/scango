const { getSecret } = require('../src/config/secrets');
const http = require('http');
const app = require('../src/app');
const { db, auth } = require('../src/config/firebase');
const { SESSION_STATUS } = require('../src/constants/sessionStatus');
const { hashCashOtp } = require('../src/utils/cryptoHelper');

/**
 * Automated Integration Test Suite for SG-035:
 * Cashier OTP Verification Endpoint (POST /api/v1/cashier/verify-payment)
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14.4 & SECURITY_AND_ACCESS.md Section 12
 */
async function runTests() {
  console.log('\n================================================================');
  console.log('🚀 RUNNING SG-035 CASHIER OTP VERIFICATION INTEGRATION TESTS');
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
    const salt = getSecret('CASH_OTP_SALT');

    // 0. Setup Users for Auth and RBAC
    const customerUser = await auth.createUser({
      email: `cashier_verify_cust_${Date.now()}_${Math.random().toString(36).substr(2, 5)}@scango.pk`,
      password: 'Password123!',
      displayName: 'Customer Shopper',
    });
    const tokenCustomer = customerUser.uid;

    const guardUser = await auth.createUser({
      email: `cashier_verify_guard_${Date.now()}_${Math.random().toString(36).substr(2, 5)}@scango.pk`,
      password: 'Password123!',
      displayName: 'Exit Guard',
    });
    await auth.setCustomUserClaims(guardUser.uid, { role: 'GATE_GUARD' });
    const tokenGuard = guardUser.uid;

    const cashierUser = await auth.createUser({
      email: `cashier_verify_cashier_${Date.now()}_${Math.random().toString(36).substr(2, 5)}@scango.pk`,
      password: 'Password123!',
      displayName: 'Counter Cashier',
    });
    await auth.setCustomUserClaims(cashierUser.uid, { role: 'CASHIER' });
    const tokenCashier = cashierUser.uid;

    const managerUser = await auth.createUser({
      email: `cashier_verify_mgr_${Date.now()}_${Math.random().toString(36).substr(2, 5)}@scango.pk`,
      password: 'Password123!',
      displayName: 'Store Manager',
    });
    await auth.setCustomUserClaims(managerUser.uid, { role: 'STORE_MANAGER' });
    const tokenManager = managerUser.uid;

    // Helper to seed sessions
    async function seedSession(id, data = {}) {
      const base = {
        session_id: id,
        customer_uid: customerUser.uid,
        status: SESSION_STATUS.PENDING_PAYMENT,
        is_locked: true,
        frozen_at: new Date().toISOString(),
        total_amount: 2530.00,
        subtotal: 2144.07,
        tax: 385.93,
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
            quantity: 1,
            total_price: 540,
          },
        ],
        ...data,
      };
      await db.collection('shopping_sessions').doc(id).set(base);
      return base;
    }

    // =========================================================================
    // SECTION 1: AUTHENTICATION & RBAC ACCESS GUARDS
    // =========================================================================
    console.log('\n--- SECTION 1: Authentication & RBAC Access Guards ---');

    // 1.1 Missing Authorization Header
    const resNoAuth = await makeRequest('POST', '/cashier/verify-payment', {
      session_id: 'SE-TEST-01',
      otp_code: '1234',
    });
    assert(resNoAuth.status === 401, 'Rejects unauthenticated request with 401');
    assert(resNoAuth.body.error && resNoAuth.body.error.code === 'AUTH_TOKEN_MISSING', 'Returns AUTH_TOKEN_MISSING');

    // 1.2 Malformed Authorization Header
    const resMalformed = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      { session_id: 'SE-TEST-01', otp_code: '1234' },
      { Authorization: 'InvalidFormatToken' }
    );
    assert(resMalformed.status === 401, 'Rejects malformed Authorization header with 401');
    assert(resMalformed.body.error && resMalformed.body.error.code === 'AUTH_TOKEN_MALFORMED', 'Returns AUTH_TOKEN_MALFORMED');

    // 1.3 CUSTOMER Role Forbidden
    const resCustRole = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      { session_id: 'SE-TEST-01', otp_code: '1234' },
      { Authorization: `Bearer ${tokenCustomer}` }
    );
    assert(resCustRole.status === 403, 'Rejects CUSTOMER role with 403 Forbidden');
    assert(resCustRole.body.error && resCustRole.body.error.code === 'FORBIDDEN_INSUFFICIENT_PERMISSIONS', 'Returns FORBIDDEN_INSUFFICIENT_PERMISSIONS');

    // 1.4 GATE_GUARD Role Forbidden
    const resGuardRole = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      { session_id: 'SE-TEST-01', otp_code: '1234' },
      { Authorization: `Bearer ${tokenGuard}` }
    );
    assert(resGuardRole.status === 403, 'Rejects GATE_GUARD role with 403 Forbidden');
    assert(resGuardRole.body.error && resGuardRole.body.error.code === 'FORBIDDEN_INSUFFICIENT_PERMISSIONS', 'Returns FORBIDDEN_INSUFFICIENT_PERMISSIONS');

    // =========================================================================
    // SECTION 2: REQUEST PAYLOAD VALIDATION
    // =========================================================================
    console.log('\n--- SECTION 2: Request Payload Validation ---');

    // 2.1 Missing session_id
    const resMissingSession = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      { otp_code: '1234' },
      { Authorization: `Bearer ${tokenCashier}` }
    );
    assert(resMissingSession.status === 400, 'Rejects missing session_id with 400');
    assert(resMissingSession.body.error && resMissingSession.body.error.code === 'VALIDATION_FAILED', 'Returns VALIDATION_FAILED');

    // 2.2 Missing otp_code
    const resMissingOtp = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      { session_id: 'SE-TEST-01' },
      { Authorization: `Bearer ${tokenCashier}` }
    );
    assert(resMissingOtp.status === 400, 'Rejects missing otp_code with 400');
    assert(resMissingOtp.body.error && resMissingOtp.body.error.code === 'VALIDATION_FAILED', 'Returns VALIDATION_FAILED');

    // 2.3 Invalid negative cash_received
    const resNegativeCash = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      { session_id: 'SE-TEST-01', otp_code: '1234', cash_received: -50 },
      { Authorization: `Bearer ${tokenCashier}` }
    );
    assert(resNegativeCash.status === 400, 'Rejects negative cash_received with 400');
    assert(resNegativeCash.body.error && resNegativeCash.body.error.code === 'INVALID_CASH_AMOUNT', 'Returns INVALID_CASH_AMOUNT');

    // =========================================================================
    // SECTION 3: SESSION STATE & PRE-CONDITION CHECKS
    // =========================================================================
    console.log('\n--- SECTION 3: Session State & Pre-Condition Checks ---');

    // 3.1 Non-existent session
    const resNotFound = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      { session_id: 'SE-NONEXISTENT-AU', otp_code: '1234' },
      { Authorization: `Bearer ${tokenCashier}` }
    );
    assert(resNotFound.status === 404, 'Rejects non-existent session with 404');
    assert(resNotFound.body.error && resNotFound.body.error.code === 'SESSION_NOT_FOUND', 'Returns SESSION_NOT_FOUND');

    // 3.2 Unfrozen session (ACTIVE, is_locked: false)
    const unfrozenSessionId = `SE-UNFROZEN-${Date.now()}`;
    await seedSession(unfrozenSessionId, { status: SESSION_STATUS.ACTIVE, is_locked: false });
    const resUnfrozen = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      { session_id: unfrozenSessionId, otp_code: '1234' },
      { Authorization: `Bearer ${tokenCashier}` }
    );
    assert(resUnfrozen.status === 400, 'Rejects active unfrozen session with 400');
    assert(resUnfrozen.body.error && resUnfrozen.body.error.code === 'SESSION_NOT_PAYABLE', 'Returns SESSION_NOT_PAYABLE');

    // 3.3 Already PAID session
    const alreadyPaidSessionId = `SE-PAID-${Date.now()}`;
    await seedSession(alreadyPaidSessionId, { status: SESSION_STATUS.PAID, payment_status: 'PAID' });
    const resAlreadyPaid = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      { session_id: alreadyPaidSessionId, otp_code: '1234' },
      { Authorization: `Bearer ${tokenCashier}` }
    );
    assert(resAlreadyPaid.status === 400, 'Rejects already PAID session with 400');
    assert(resAlreadyPaid.body.error && resAlreadyPaid.body.error.code === 'SESSION_ALREADY_PAID', 'Returns SESSION_ALREADY_PAID');

    // 3.4 Cancelled session
    const cancelledSessionId = `SE-CANCELLED-${Date.now()}`;
    await seedSession(cancelledSessionId, { status: SESSION_STATUS.CANCELLED });
    const resCancelled = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      { session_id: cancelledSessionId, otp_code: '1234' },
      { Authorization: `Bearer ${tokenCashier}` }
    );
    assert(resCancelled.status === 400, 'Rejects CANCELLED session with 400');
    assert(resCancelled.body.error && resCancelled.body.error.code === 'SESSION_CANCELLED', 'Returns SESSION_CANCELLED');

    // 3.5 Session missing Cash OTP object
    const noOtpSessionId = `SE-NO-OTP-${Date.now()}`;
    await seedSession(noOtpSessionId, { status: SESSION_STATUS.PENDING_PAYMENT, is_locked: true, cash_otp: null });
    const resNoOtp = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      { session_id: noOtpSessionId, otp_code: '1234' },
      { Authorization: `Bearer ${tokenCashier}` }
    );
    assert(resNoOtp.status === 400, 'Rejects session without Cash OTP with 400');
    assert(resNoOtp.body.error && resNoOtp.body.error.code === 'NO_ACTIVE_CASH_OTP', 'Returns NO_ACTIVE_CASH_OTP');

    // =========================================================================
    // SECTION 4: CASH AMOUNT & EXPIRATION CHECKS
    // =========================================================================
    console.log('\n--- SECTION 4: Cash Amount & Expiration Checks ---');

    // 4.1 Insufficient physical cash tendered
    const insufficientCashSessionId = `SE-INSUFFICIENT-${Date.now()}`;
    const testOtp41 = '4812';
    await seedSession(insufficientCashSessionId, {
      total_amount: 2530.00,
      cash_otp: {
        otp_hash: hashCashOtp(testOtp41, salt),
        expires_at: new Date(Date.now() + 600000).toISOString(),
        attempts: 0,
        max_attempts: 3,
        is_locked: false,
        is_redeemed: false,
      },
    });
    const resInsufficient = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      { session_id: insufficientCashSessionId, otp_code: testOtp41, cash_received: 2000.00 },
      { Authorization: `Bearer ${tokenCashier}` }
    );
    assert(resInsufficient.status === 400, 'Rejects insufficient cash tendered with 400');
    assert(resInsufficient.body.error && resInsufficient.body.error.code === 'INSUFFICIENT_CASH_AMOUNT', 'Returns INSUFFICIENT_CASH_AMOUNT');

    // 4.2 Expired Cash OTP
    const expiredSessionId = `SE-EXPIRED-${Date.now()}`;
    const testOtp42 = '7711';
    await seedSession(expiredSessionId, {
      total_amount: 1500.00,
      cash_otp: {
        otp_hash: hashCashOtp(testOtp42, salt),
        expires_at: new Date(Date.now() - 60000).toISOString(), // expired 1 minute ago
        attempts: 0,
        max_attempts: 3,
        is_locked: false,
        is_redeemed: false,
      },
    });
    const resExpired = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      { session_id: expiredSessionId, otp_code: testOtp42, cash_received: 1500.00 },
      { Authorization: `Bearer ${tokenCashier}` }
    );
    assert(resExpired.status === 400, 'Rejects expired Cash OTP with 400');
    assert(resExpired.body.error && resExpired.body.error.code === 'OTP_EXPIRED', 'Returns OTP_EXPIRED');

    // =========================================================================
    // SECTION 5: BRUTE FORCE & FAILED ATTEMPT MANAGEMENT
    // =========================================================================
    console.log('\n--- SECTION 5: Brute Force & Attempt Lockout ---');

    const bruteForceSessionId = `SE-BRUTE-${Date.now()}`;
    const correctOtp = '9876';
    await seedSession(bruteForceSessionId, {
      total_amount: 1200.00,
      cash_otp: {
        otp_hash: hashCashOtp(correctOtp, salt),
        expires_at: new Date(Date.now() + 600000).toISOString(),
        attempts: 0,
        max_attempts: 3,
        is_locked: false,
        is_redeemed: false,
      },
    });

    // 5.1 First incorrect attempt
    const resFail1 = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      { session_id: bruteForceSessionId, otp_code: '0001', cash_received: 1200.00 },
      { Authorization: `Bearer ${tokenCashier}` }
    );
    assert(resFail1.status === 400, 'First incorrect attempt returns 400');
    assert(resFail1.body.error && resFail1.body.error.code === 'INVALID_OTP_CODE', 'Returns INVALID_OTP_CODE');
    assert(resFail1.body.error.details && resFail1.body.error.details.remaining_attempts === 2, 'Details show 2 remaining attempts');

    let snapBrute = await db.collection('shopping_sessions').doc(bruteForceSessionId).get();
    assert(snapBrute.data().cash_otp.attempts === 1, 'Firestore records 1 attempt');

    // 5.2 Second incorrect attempt
    const resFail2 = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      { session_id: bruteForceSessionId, otp_code: '0002', cash_received: 1200.00 },
      { Authorization: `Bearer ${tokenCashier}` }
    );
    assert(resFail2.status === 400, 'Second incorrect attempt returns 400');
    assert(resFail2.body.error && resFail2.body.error.code === 'INVALID_OTP_CODE', 'Returns INVALID_OTP_CODE');
    assert(resFail2.body.error.details && resFail2.body.error.details.remaining_attempts === 1, 'Details show 1 remaining attempt');

    snapBrute = await db.collection('shopping_sessions').doc(bruteForceSessionId).get();
    assert(snapBrute.data().cash_otp.attempts === 2, 'Firestore records 2 attempts');

    // 5.3 Third incorrect attempt -> Locks OTP
    const resFail3 = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      { session_id: bruteForceSessionId, otp_code: '0003', cash_received: 1200.00 },
      { Authorization: `Bearer ${tokenCashier}` }
    );
    assert(resFail3.status === 403, 'Third incorrect attempt triggers 403 Forbidden lockout');
    assert(resFail3.body.error && resFail3.body.error.code === 'OTP_LOCKED_MAX_ATTEMPTS_EXCEEDED', 'Returns OTP_LOCKED_MAX_ATTEMPTS_EXCEEDED');

    snapBrute = await db.collection('shopping_sessions').doc(bruteForceSessionId).get();
    assert(snapBrute.data().cash_otp.attempts === 3, 'Firestore records 3 attempts');
    assert(snapBrute.data().cash_otp.is_locked === true, 'Firestore marks is_locked: true');

    // 5.4 Verify security alert audit log written
    const auditLogsQuery = await db.collection('audit_logs')
      .where('session_id', '==', bruteForceSessionId)
      .where('event_type', '==', 'OTP_BRUTE_FORCE')
      .get();
    assert(!auditLogsQuery.empty, 'Audit log records OTP_BRUTE_FORCE security event');

    // 5.5 Subsequent attempt even with correct OTP is rejected because code is locked
    const resAttemptLocked = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      { session_id: bruteForceSessionId, otp_code: correctOtp, cash_received: 1200.00 },
      { Authorization: `Bearer ${tokenCashier}` }
    );
    assert(resAttemptLocked.status === 403, 'Subsequent attempt on locked OTP returns 403');
    assert(resAttemptLocked.body.error.code === 'OTP_LOCKED_MAX_ATTEMPTS_EXCEEDED', 'Rejects with OTP_LOCKED_MAX_ATTEMPTS_EXCEEDED');

    // =========================================================================
    // SECTION 6: SUCCESSFUL VERIFICATION & ATOMIC SETTLEMENT
    // =========================================================================
    console.log('\n--- SECTION 6: Successful Verification & Atomic Settlement ---');

    const validSessionId = `SE-VALID-${Date.now()}`;
    const validOtp = '4812';
    await seedSession(validSessionId, {
      total_amount: 2530.00,
      cash_otp: {
        otp_hash: hashCashOtp(validOtp, salt),
        expires_at: new Date(Date.now() + 600000).toISOString(),
        attempts: 0,
        max_attempts: 3,
        is_locked: false,
        is_redeemed: false,
      },
    });

    const resSuccess = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      {
        session_id: validSessionId,
        otp_code: validOtp,
        cash_received: 3000.00,
      },
      { Authorization: `Bearer ${tokenCashier}` }
    );

    assert(resSuccess.status === 200, 'Successful verification returns 200 OK');
    assert(resSuccess.body.success === true, 'Returns success: true');
    assert(resSuccess.body.data.session_id === validSessionId, 'Returns matching session_id');
    assert(resSuccess.body.data.status === 'PAID', 'Returns status: PAID');
    assert(resSuccess.body.data.amount_settled === 2530.00, 'Returns amount_settled: 2530.00');
    assert(resSuccess.body.data.cash_received === 3000.00, 'Returns cash_received: 3000.00');
    assert(resSuccess.body.data.change_returned === 470.00, 'Calculates change_returned: 470.00');
    assert(resSuccess.body.data.verified_by === tokenCashier, 'Returns verified_by cashier UID');
    assert(Boolean(resSuccess.body.data.paid_at), 'Returns valid paid_at timestamp');

    // Verify Firestore state
    const validSnap = await db.collection('shopping_sessions').doc(validSessionId).get();
    const updatedData = validSnap.data();
    assert(updatedData.status === 'PAID', 'Firestore session status transitioned to PAID');
    assert(updatedData.payment_status === 'PAID', 'Firestore payment_status is PAID');
    assert(updatedData.payment_method === 'CASH', 'Firestore payment_method is CASH');
    assert(updatedData.amount_settled === 2530.00, 'Firestore amount_settled is 2530.00');
    assert(updatedData.cashier_uid === tokenCashier, 'Firestore records cashier_uid');
    assert(updatedData.cash_otp.is_redeemed === true, 'Firestore marks cash_otp.is_redeemed = true');

    // Verify Audit Log
    const successAuditQuery = await db.collection('audit_logs')
      .where('session_id', '==', validSessionId)
      .where('action', '==', 'CASH_PAYMENT_VERIFIED')
      .get();
    assert(!successAuditQuery.empty, 'Audit log records CASH_PAYMENT_VERIFIED event');
    const auditData = successAuditQuery.docs[0].data();
    assert(auditData.performed_by === tokenCashier, 'Audit log tracks cashier UID');
    assert(auditData.details.change_returned === 470.00, 'Audit log tracks change returned');

    // =========================================================================
    // SECTION 7: REPLAY PROTECTION (ALREADY REDEEMED / PAID)
    // =========================================================================
    console.log('\n--- SECTION 7: Replay Protection ---');

    const resReplay = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      {
        session_id: validSessionId,
        otp_code: validOtp,
        cash_received: 2530.00,
      },
      { Authorization: `Bearer ${tokenCashier}` }
    );
    assert(resReplay.status === 400, 'Replay attempt on settled session returns 400');
    assert(
      resReplay.body.error.code === 'SESSION_ALREADY_PAID' || resReplay.body.error.code === 'OTP_ALREADY_REDEEMED',
      'Rejects replay with SESSION_ALREADY_PAID or OTP_ALREADY_REDEEMED'
    );

    // =========================================================================
    // SECTION 8: SUPERVISOR (STORE_MANAGER) OVERRIDE VERIFICATION
    // =========================================================================
    console.log('\n--- SECTION 8: Store Manager Supervisor Verification ---');

    const managerSessionId = `SE-MGR-${Date.now()}`;
    const mgrOtp = '5555';
    await seedSession(managerSessionId, {
      total_amount: 1800.00,
      cash_otp: {
        otp_hash: hashCashOtp(mgrOtp, salt),
        expires_at: new Date(Date.now() + 600000).toISOString(),
        attempts: 0,
        max_attempts: 3,
        is_locked: false,
        is_redeemed: false,
      },
    });

    const resManager = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      {
        session_id: managerSessionId,
        otp_code: mgrOtp,
        cash_received: 2000.00,
      },
      { Authorization: `Bearer ${tokenManager}` }
    );
    assert(resManager.status === 200, 'STORE_MANAGER role can verify cash payment');
    assert(resManager.body.data.status === 'PAID', 'Returns status PAID for manager verification');
    assert(resManager.body.data.verified_by === tokenManager, 'Records manager UID as verified_by');

    // =================================================================
    // SECTION 6: Cashier Session Lookup API (SG-038)
    // =================================================================
    console.log('\n--- SECTION 6: Cashier Session Lookup API (SG-038) ---');

    // 1. Rejects unauthenticated lookup
    const resLookupNoAuth = await makeRequest('GET', `/cashier/lookup/${managerSessionId}`);
    assert(resLookupNoAuth.status === 401, 'Rejects unauthenticated lookup with 401');

    // 2. Customer role is rejected by RBAC
    const resLookupCustRole = await makeRequest(
      'GET',
      `/cashier/lookup/${managerSessionId}`,
      null,
      { Authorization: `Bearer ${tokenCustomer}` }
    );
    assert(resLookupCustRole.status === 403, 'Rejects customer role with 403 FORBIDDEN');

    // 3. Cashier can lookup by full session ID
    const resLookupFull = await makeRequest(
      'GET',
      `/cashier/lookup/${managerSessionId}`,
      null,
      { Authorization: `Bearer ${tokenCashier}` }
    );
    assert(resLookupFull.status === 200, 'Cashier can lookup by full Session ID');
    assert(resLookupFull.body.data.session.session_id === managerSessionId, 'Lookup returns correct session data');

    // 4. Lookup by 233689-SE format
    const sampleId = 'SE-233689-AU';
    await db.collection('shopping_sessions').doc(sampleId).set({
      session_id: sampleId,
      customer_uid: 'cust_lookup_test_1',
      customer_name: 'Haris Khan',
      status: SESSION_STATUS.PENDING_PAYMENT,
      is_locked: true,
      total_amount: 2530.00,
      items: [
        { barcode: '8964000100117', name: 'Tapal Danedar Tea 400g', quantity: 2, total_price: 2530.00 },
      ],
      created_at: new Date().toISOString(),
    });

    const resLookupFormatted = await makeRequest(
      'GET',
      '/cashier/lookup/233689-SE',
      null,
      { Authorization: `Bearer ${tokenCashier}` }
    );
    assert(resLookupFormatted.status === 200, 'Cashier can lookup by 233689-SE format');
    assert(resLookupFormatted.body.data.session.session_id === sampleId, 'Returns matched session for 233689-SE');

    // 5. Lookup by 6-digit numeric portion (233689)
    const resLookupNumeric = await makeRequest(
      'GET',
      '/cashier/lookup/233689',
      null,
      { Authorization: `Bearer ${tokenCashier}` }
    );
    assert(resLookupNumeric.status === 200, 'Cashier can lookup by 6-digit number');
    assert(resLookupNumeric.body.data.session.session_id === sampleId, 'Returns matched session for 6-digit number');

    for (const [id, method] of [['ABCDEF', 'CASH'], ['QWERTY', 'PHYSICAL_CARD']]) {
      const ref = db.collection('shopping_sessions').doc(id);
      await ref.set({ session_id: id, customer_name: 'Test shopper', status: 'PENDING_PAYMENT',
        is_locked: true, total_amount: 100, items: [] });
      const headers = { Authorization: `Bearer ${tokenCashier}` };
      const lookup = await makeRequest('GET', '/cashier/lookup/' + id.toLowerCase(), null, headers);
      assert(lookup.body.data?.session?.customer_name === 'Test shopper', 'Cashier sees shopper by six-letter ID');
      const body = { session_id: id, payment_method: method, cash_received: 120 };
      const settled = await makeRequest('POST', '/cashier/verify-payment', body, headers);
      assert(settled.status === 200, method + ' settles without OTP');
      assert((await ref.get()).data().payment_method === method, 'Tender is recorded');
      assert(settled.body.data?.change_returned === (method === 'CASH' ? 20 : 0), 'Correct change');
      const repeat = await makeRequest('POST', '/cashier/verify-payment', body, headers);
      assert(repeat.status === 400, 'Duplicate payment is rejected');
    }

    // 6. 404 for unknown session query
    const resLookupNotFound = await makeRequest(
      'GET',
      '/cashier/lookup/NON_EXISTENT_999',
      null,
      { Authorization: `Bearer ${tokenCashier}` }
    );
    assert(resLookupNotFound.status === 404, 'Returns 404 for unknown session query');
    assert(resLookupNotFound.body.error && resLookupNotFound.body.error.code === 'SESSION_NOT_FOUND', 'Returns SESSION_NOT_FOUND error code');

  } catch (err) {
    console.error('Fatal error during test run:', err);
    failed++;
  } finally {
    server.close();
    console.log('\n================================================================');
    console.log(`SUMMARY: ${passed} passed, ${failed} failed`);
    console.log('================================================================\n');
    if (failed > 0) {
      process.exit(1);
    }
  }
}

runTests();
