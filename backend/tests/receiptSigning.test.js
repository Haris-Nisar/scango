const { getSecret } = require('../src/config/secrets');
const http = require('http');
const app = require('../src/app');
const { db, auth } = require('../src/config/firebase');
const { SESSION_STATUS } = require('../src/constants/sessionStatus');
const cashierService = require('../src/services/cashier.service');
const receiptService = require('../src/services/receipt.service');
const { verifyReceiptQrPayload, hashCashOtp } = require('../src/utils/cryptoHelper');

/**
 * Automated Integration Test Suite for SG-036:
 * HMAC-SHA256 Receipt Signing Service (EPIC-12)
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14.5 & 19
 * and docs/SECURITY_AND_ACCESS.md Section 13
 */
async function runTests() {
  console.log('\n================================================================');
  console.log('🚀 RUNNING SG-036 HMAC-SHA256 RECEIPT SIGNING INTEGRATION TESTS');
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
    const qrSecret = getSecret('RECEIPT_HMAC_SECRET', ['QR_HMAC_SECRET']);
    const cashSalt = getSecret('CASH_OTP_SALT');

    // 0. Setup Users
    const customerUserA = await auth.createUser({
      email: `receipt_cust_a_${Date.now()}_${Math.random().toString(36).substr(2, 5)}@scango.pk`,
      password: 'Password123!',
      displayName: 'Customer Salman',
    });
    const tokenCustomerA = customerUserA.uid;

    const customerUserB = await auth.createUser({
      email: `receipt_cust_b_${Date.now()}_${Math.random().toString(36).substr(2, 5)}@scango.pk`,
      password: 'Password123!',
      displayName: 'Customer Usman',
    });
    const tokenCustomerB = customerUserB.uid;

    const guardUser = await auth.createUser({
      email: `receipt_guard_${Date.now()}_${Math.random().toString(36).substr(2, 5)}@scango.pk`,
      password: 'Password123!',
      displayName: 'Security Guard',
    });
    await auth.setCustomUserClaims(guardUser.uid, { role: 'GATE_GUARD' });
    const tokenGuard = guardUser.uid;

    const cashierUser = await auth.createUser({
      email: `receipt_cashier_${Date.now()}_${Math.random().toString(36).substr(2, 5)}@scango.pk`,
      password: 'Password123!',
      displayName: 'Counter Cashier',
    });
    await auth.setCustomUserClaims(cashierUser.uid, { role: 'CASHIER' });
    const tokenCashier = cashierUser.uid;

    // Helper to seed sessions
    async function seedSession(id, data = {}) {
      const base = {
        session_id: id,
        customer_uid: customerUserA.uid,
        customer_name: 'Customer Salman',
        status: SESSION_STATUS.PAID,
        payment_status: 'PAID',
        payment_method: 'JAZZCASH',
        paid_at: new Date().toISOString(),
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
    // SECTION 1: AUTHENTICATION & ACCESS BOUNDARIES
    // =========================================================================
    console.log('\n--- SECTION 1: Authentication & Access Boundaries ---');

    // 1.1 Unauthenticated request
    const resNoAuth = await makeRequest('POST', '/receipts/generate', {
      session_id: 'SE-TEST-01',
    });
    assert(resNoAuth.status === 401, 'Rejects unauthenticated request with 401');
    assert(resNoAuth.body.error.code === 'AUTH_TOKEN_MISSING', 'Returns AUTH_TOKEN_MISSING');

    // 1.2 Customer B forbidden from generating Customer A's receipt
    const foreignSessionId = `SE-CUSTA-${Date.now()}`;
    await seedSession(foreignSessionId, { customer_uid: customerUserA.uid });
    const resForbiddenGen = await makeRequest(
      'POST',
      '/receipts/generate',
      { session_id: foreignSessionId },
      { Authorization: `Bearer ${tokenCustomerB}` }
    );
    assert(resForbiddenGen.status === 403, 'Customer B forbidden from generating Customer A receipt (403)');
    assert(resForbiddenGen.body.error.code === 'FORBIDDEN_SESSION_ACCESS', 'Returns FORBIDDEN_SESSION_ACCESS');

    // 1.3 Customer B forbidden from viewing Customer A's receipt
    const resForbiddenGet = await makeRequest(
      'GET',
      `/receipts/${foreignSessionId}`,
      null,
      { Authorization: `Bearer ${tokenCustomerB}` }
    );
    assert(resForbiddenGet.status === 403, 'Customer B forbidden from fetching Customer A receipt (403)');
    assert(resForbiddenGet.body.error.code === 'FORBIDDEN_SESSION_ACCESS', 'Returns FORBIDDEN_SESSION_ACCESS');

    // =========================================================================
    // SECTION 2: REQUEST VALIDATION & SESSION PRE-CONDITIONS
    // =========================================================================
    console.log('\n--- SECTION 2: Request Validation & Pre-conditions ---');

    // 2.1 Missing session_id
    const resMissingSession = await makeRequest(
      'POST',
      '/receipts/generate',
      {},
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    assert(resMissingSession.status === 400, 'Rejects missing session_id with 400');
    assert(resMissingSession.body.error.code === 'VALIDATION_FAILED', 'Returns VALIDATION_FAILED');

    // 2.2 Non-existent session
    const resNotFound = await makeRequest(
      'POST',
      '/receipts/generate',
      { session_id: 'SE-NONEXISTENT-AU' },
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    assert(resNotFound.status === 404, 'Rejects non-existent session with 404');
    assert(resNotFound.body.error.code === 'SESSION_NOT_FOUND', 'Returns SESSION_NOT_FOUND');

    // 2.3 Unpaid session (status: ACTIVE)
    const activeSessionId = `SE-ACTIVE-${Date.now()}`;
    await seedSession(activeSessionId, { status: SESSION_STATUS.ACTIVE, payment_status: 'UNPAID' });
    const resUnpaidActive = await makeRequest(
      'POST',
      '/receipts/generate',
      { session_id: activeSessionId },
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    assert(resUnpaidActive.status === 400, 'Rejects ACTIVE unpaid session with 400');
    assert(resUnpaidActive.body.error.code === 'SESSION_NOT_PAID', 'Returns SESSION_NOT_PAID');

    // 2.4 Unpaid session (status: PENDING_PAYMENT)
    const pendingSessionId = `SE-PENDING-${Date.now()}`;
    await seedSession(pendingSessionId, { status: SESSION_STATUS.PENDING_PAYMENT, payment_status: 'UNPAID' });
    const resUnpaidPending = await makeRequest(
      'POST',
      '/receipts/generate',
      { session_id: pendingSessionId },
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    assert(resUnpaidPending.status === 400, 'Rejects PENDING_PAYMENT unpaid session with 400');
    assert(resUnpaidPending.body.error.code === 'SESSION_NOT_PAID', 'Returns SESSION_NOT_PAID');

    // 2.5 Cancelled session
    const cancelledSessionId = `SE-CANCELLED-${Date.now()}`;
    await seedSession(cancelledSessionId, { status: SESSION_STATUS.CANCELLED });
    const resCancelled = await makeRequest(
      'POST',
      '/receipts/generate',
      { session_id: cancelledSessionId },
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    assert(resCancelled.status === 400, 'Rejects CANCELLED session with 400');
    assert(resCancelled.body.error.code === 'SESSION_NOT_PAID', 'Returns SESSION_NOT_PAID');

    // =========================================================================
    // SECTION 3: CRYPTOGRAPHIC QR RECEIPT GENERATION & TOKEN INTEGRITY
    // =========================================================================
    console.log('\n--- SECTION 3: Cryptographic QR Receipt Generation ---');

    const validSessionId = `SE-233689-AU`;
    await seedSession(validSessionId, {
      total_amount: 2530.00,
      status: SESSION_STATUS.PAID,
      payment_status: 'PAID',
      payment_method: 'Hand Cash',
      paid_at: '2026-11-22T10:48:30.000Z',
    });

    const resGenerate = await makeRequest(
      'POST',
      '/receipts/generate',
      { session_id: validSessionId },
      { Authorization: `Bearer ${tokenCustomerA}` }
    );

    assert(resGenerate.status === 200, 'Generates receipt successfully with 200 OK');
    assert(resGenerate.body.success === true, 'Returns success: true');

    const receipt = resGenerate.body.data;
    assert(receipt.session_id === validSessionId, 'Returns matching session_id');
    assert(receipt.receipt_no === '233689-SE', 'Formats receipt_no as 233689-SE per spec');
    assert(receipt.total_amount === 2530.00, 'Returns total_amount: 2530.00');
    assert(receipt.is_redeemed === false, 'is_redeemed initialized to false');
    assert(Boolean(receipt.receipt_token), 'Generates non-empty receipt_token');

    // Verify UUID format: 8-4-4-4-12 hex characters
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    assert(uuidRegex.test(receipt.receipt_token), 'receipt_token is a valid UUID v4');

    // Verify raw_qr_payload format: [HEADER].[PAYLOAD].[HMAC-SHA256 SIGNATURE]
    assert(Boolean(receipt.raw_qr_payload), 'Returns non-empty raw_qr_payload');
    const parts = receipt.raw_qr_payload.split('.');
    assert(parts.length === 3, 'raw_qr_payload consists of exactly 3 parts separated by dots');

    // Verify header decodes to JWT HS256
    const decodedHeader = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    assert(decodedHeader.alg === 'HS256', 'JWS header specifies alg: HS256');
    assert(decodedHeader.typ === 'JWT', 'JWS header specifies typ: JWT');

    // Verify payload contents
    const decodedPayload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    assert(decodedPayload.sessionId === validSessionId, 'Payload binds sessionId strictly');
    assert(decodedPayload.receiptNo === '233689-SE', 'Payload contains receiptNo');
    assert(decodedPayload.paidAmount === 2530.00, 'Payload contains paidAmount');
    assert(decodedPayload.token === receipt.receipt_token, 'Payload binds unique UUID token/nonce');
    assert(Boolean(decodedPayload.paidTimestamp), 'Payload contains paid timestamp');

    // Verify HMAC-SHA256 signature using timing-safe verification utility
    const verifyResult = verifyReceiptQrPayload(receipt.raw_qr_payload, qrSecret);
    assert(verifyResult.isValid === true, 'Timing-safe HMAC-SHA256 signature verification succeeds');
    assert(verifyResult.payload.sessionId === validSessionId, 'Decoded payload matches session');

    // =========================================================================
    // SECTION 4: ANTI-TAMPERING & CRYPTOGRAPHIC FRAUD DEFENSES
    // =========================================================================
    console.log('\n--- SECTION 4: Anti-Tampering & Cryptographic Fraud Defenses ---');

    // 4.1 Tampered Amount (Customer tries to modify 2530 -> 100 in payload)
    const tamperedPayload = { ...decodedPayload, paidAmount: 100.00 };
    const fakePayloadB64 = Buffer.from(JSON.stringify(tamperedPayload)).toString('base64url');
    const tamperedQr1 = `${parts[0]}.${fakePayloadB64}.${parts[2]}`;
    const resTampered1 = verifyReceiptQrPayload(tamperedQr1, qrSecret);
    assert(resTampered1.isValid === false, 'Tampered amount payload fails signature verification');
    assert(resTampered1.error === 'SIGNATURE_MISMATCH', 'Returns SIGNATURE_MISMATCH error');

    // 4.2 Tampered Session ID (Attacker swaps session ID in QR)
    const tamperedSessionPayload = { ...decodedPayload, sessionId: 'SE-ATTACKER-AU' };
    const fakeSessionB64 = Buffer.from(JSON.stringify(tamperedSessionPayload)).toString('base64url');
    const tamperedQr2 = `${parts[0]}.${fakeSessionB64}.${parts[2]}`;
    const resTampered2 = verifyReceiptQrPayload(tamperedQr2, qrSecret);
    assert(resTampered2.isValid === false, 'Tampered session ID payload fails signature verification');

    // 4.3 Fake signature
    const fakeSignatureQr = `${parts[0]}.${parts[1]}.fake_malicious_signature_hash`;
    const resFakeSig = verifyReceiptQrPayload(fakeSignatureQr, qrSecret);
    assert(resFakeSig.isValid === false, 'Invalid signature rejected');

    // 4.4 Verify via Receipt API endpoint POST /api/v1/receipts/verify
    const resApiVerifyValid = await makeRequest(
      'POST',
      '/receipts/verify',
      { raw_qr_payload: receipt.raw_qr_payload },
      { Authorization: `Bearer ${tokenGuard}` }
    );
    assert(resApiVerifyValid.status === 200, 'POST /receipts/verify succeeds for valid QR');
    assert(resApiVerifyValid.body.data.isValid === true, 'Endpoint reports isValid: true');

    const resApiVerifyInvalid = await makeRequest(
      'POST',
      '/receipts/verify',
      { raw_qr_payload: tamperedQr1 },
      { Authorization: `Bearer ${tokenGuard}` }
    );
    assert(resApiVerifyInvalid.body.data.isValid === false, 'Endpoint reports isValid: false for tampered QR');

    // =========================================================================
    // SECTION 5: FIRESTORE PERSISTENCE & AUDIT TRAILS
    // =========================================================================
    console.log('\n--- SECTION 5: Firestore Persistence & Audit Trails ---');

    // 5.1 Verify session document updated with nested receipt map
    const sessionSnap = await db.collection('shopping_sessions').doc(validSessionId).get();
    const sessionData = sessionSnap.data();
    assert(Boolean(sessionData.receipt), 'Session document contains nested receipt map');
    assert(sessionData.receipt.receipt_token === receipt.receipt_token, 'Session stores matching receipt_token');
    assert(sessionData.receipt.raw_qr_payload === receipt.raw_qr_payload, 'Session stores raw_qr_payload');
    assert(sessionData.receipt_id === '233689-SE', 'Session links receipt_id');

    // 5.2 Verify dedicated receipts collection record
    const receiptSnap = await db.collection('receipts').doc('233689-SE').get();
    assert(receiptSnap.exists, 'Receipt record saved to /receipts/{receiptNo}');
    const receiptDocData = receiptSnap.data();
    assert(receiptDocData.session_id === validSessionId, 'Receipt document links session_id');
    assert(receiptDocData.total_amount === 2530.00, 'Receipt document records total_amount');
    assert(receiptDocData.items.length === 2, 'Receipt document archives item snapshots');
    assert(receiptDocData.is_redeemed === false, 'Receipt document has is_redeemed: false');

    // 5.3 Verify audit log record
    const auditQuery = await db.collection('audit_logs')
      .where('session_id', '==', validSessionId)
      .where('action', '==', 'QR_RECEIPT_GENERATED')
      .get();
    assert(!auditQuery.empty, 'Audit log records QR_RECEIPT_GENERATED event');
    assert(auditQuery.docs[0].data().details.receipt_token === receipt.receipt_token, 'Audit log stores receipt_token');

    // =========================================================================
    // SECTION 6: IDEMPOTENCY & QUERY API
    // =========================================================================
    console.log('\n--- SECTION 6: Idempotency & Query API ---');

    // 6.1 Calling generateReceipt again returns the identical token without re-issuing
    const resIdempotent = await makeRequest(
      'POST',
      '/receipts/generate',
      { session_id: validSessionId },
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    assert(resIdempotent.status === 200, 'Idempotent call returns 200');
    assert(resIdempotent.body.data.receipt_token === receipt.receipt_token, 'Idempotent call returns same receipt_token');
    assert(resIdempotent.body.data.raw_qr_payload === receipt.raw_qr_payload, 'Idempotent call returns same payload');

    // 6.2 GET /api/v1/receipts/:sessionId by Customer
    const resGetReceiptCust = await makeRequest(
      'GET',
      `/receipts/${validSessionId}`,
      null,
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    assert(resGetReceiptCust.status === 200, 'Customer retrieves receipt via GET /receipts/:sessionId');
    assert(resGetReceiptCust.body.data.receipt_no === '233689-SE', 'Retrieved receipt contains receipt_no');
    assert(resGetReceiptCust.body.data.receipt_token === receipt.receipt_token, 'Retrieved receipt contains receipt_token');

    // 6.3 GET /api/v1/receipts/:sessionId by Gate Guard
    const resGetReceiptGuard = await makeRequest(
      'GET',
      `/receipts/${validSessionId}`,
      null,
      { Authorization: `Bearer ${tokenGuard}` }
    );
    assert(resGetReceiptGuard.status === 200, 'Gate Guard can query receipt via GET /receipts/:sessionId');

    // =========================================================================
    // SECTION 7: AUTOMATIC RECEIPT ISSUANCE ON CASHIER CONFIRMATION
    // =========================================================================
    console.log('\n--- SECTION 7: Automatic Receipt Issuance on Cashier Settlement ---');

    const autoReceiptSessionId = `SE-AUTORCP-${Date.now()}`;
    const autoOtp = '3491';
    await seedSession(autoReceiptSessionId, {
      total_amount: 1500.00,
      status: SESSION_STATUS.PENDING_PAYMENT,
      payment_status: 'PENDING',
      is_locked: true,
      cash_otp: {
        otp_hash: hashCashOtp(autoOtp, cashSalt),
        expires_at: new Date(Date.now() + 600000).toISOString(),
        attempts: 0,
        max_attempts: 3,
        is_locked: false,
        is_redeemed: false,
      },
    });

    const verifyPaymentRes = await cashierService.verifyPayment({
      sessionId: autoReceiptSessionId,
      otpCode: autoOtp,
      cashReceived: 1500.00,
      cashierUid: cashierUser.uid,
    });

    assert(verifyPaymentRes.status === 'PAID', 'Cashier confirms payment status PAID');
    assert(Boolean(verifyPaymentRes.receipt), 'Cashier settlement auto-attaches generated receipt');
    assert(verifyPaymentRes.receipt.session_id === autoReceiptSessionId, 'Auto receipt has matching session_id');
    assert(Boolean(verifyPaymentRes.receipt.receipt_token), 'Auto receipt contains UUID receipt_token');
    assert(Boolean(verifyPaymentRes.receipt.raw_qr_payload), 'Auto receipt contains signed raw_qr_payload');

    // Verify session in DB now has the receipt
    const autoSnap = await db.collection('shopping_sessions').doc(autoReceiptSessionId).get();
    assert(Boolean(autoSnap.data().receipt), 'Session in Firestore auto-populated with receipt map');
    assert(autoSnap.data().receipt.is_redeemed === false, 'Auto receipt has is_redeemed: false');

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
