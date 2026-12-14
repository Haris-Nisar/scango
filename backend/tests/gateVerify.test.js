const { getSecret } = require('../src/config/secrets');
const http = require('http');
const app = require('../src/app');
const { db, auth } = require('../src/config/firebase');
const { SESSION_STATUS } = require('../src/constants/sessionStatus');
const receiptService = require('../src/services/receipt.service');
const gateService = require('../src/services/gate.service');
const { createReceiptQrPayload } = require('../src/utils/cryptoHelper');

/**
 * Automated Integration Test Suite for SG-041 & SG-044:
 * Gate Guard Loss Prevention & Receipt Verification Service (EPIC-14)
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14.5 & docs/SECURITY_AND_ACCESS.md Section 13
 */
async function runTests() {
  console.log('\n================================================================');
  console.log('🚀 RUNNING SG-041 / SG-044 GATE GUARD RECEIPT VERIFICATION TESTS');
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
    const timestamp = Date.now();
    const guardUser = await auth.createUser({ email: `guard_${timestamp}@scango.pk` });
    await auth.setCustomUserClaims(guardUser.uid, { role: 'GATE_GUARD' });
    const guardUid = guardUser.uid;
    const guardToken = guardUser.uid;

    const custUser = await auth.createUser({ email: `cust_${timestamp}@scango.pk` });
    await auth.setCustomUserClaims(custUser.uid, { role: 'CUSTOMER' });
    const customerToken = custUser.uid;

    // Seed guard user profile
    await db.collection('users').doc(guardUid).set({
      uid: guardUid,
      email: `guard_${timestamp}@scango.pk`,
      name: 'Gate Officer Tariq',
      role: 'GATE_GUARD',
      created_at: new Date().toISOString(),
    });

    console.log('\n--- SECTION 1: Gate Route RBAC Security ---');
    // Test 1: Unauthenticated request rejected
    const unauthRes = await makeRequest('POST', '/gate/verify-receipt', {
      raw_qr_payload: 'dummy',
    });
    assert(unauthRes.status === 401, 'Rejects unauthenticated request with 401');

    // Test 2: Unauthorized role rejected (Customer role cannot call gate verification)
    const custRes = await makeRequest(
      'POST',
      '/gate/verify-receipt',
      { raw_qr_payload: 'dummy' },
      { Authorization: `Bearer ${customerToken}` }
    );
    assert(custRes.status === 403, 'Rejects CUSTOMER role from gate verification with 403');

    console.log('\n--- SECTION 2: PAID Receipt Verification ---');
    // Setup a valid PAID session with signed QR receipt
    const validSessionId = `SE-233689-AU`;
    const nowIso = new Date().toISOString();
    await db.collection('shopping_sessions').doc(validSessionId).set({
      session_id: validSessionId,
      display_id: '233689',
      start_time: '2025-01-01T00:00:00.000Z',
      customer_uid: custUser.uid,
      customer_name: 'Muhammad Salman',
      status: SESSION_STATUS.PAID,
      payment_status: 'PAID',
      items: [
        { product_id: 'prod_1', name: 'Dalda Oil', price: 540, quantity: 2, total_price: 1080 },
        { product_id: 'prod_2', name: 'Tapal Danedar', price: 1450, quantity: 1, total_price: 1450 },
      ],
      total_amount: 2530.00,
      total_items: 3,
      store_id: 'STORE-ISB-01',
      created_at: nowIso,
      updated_at: nowIso,
    });

    // Generate valid cryptographic receipt
    const receipt = await receiptService.generateReceipt(validSessionId);

    // Test 3: Gate verification of valid signed payload
    const verifyRes = await makeRequest(
      'POST',
      '/gate/verify-receipt',
      { raw_qr_payload: receipt.raw_qr_payload },
      { Authorization: `Bearer ${guardToken}` }
    );
    assert(verifyRes.status === 200, 'Valid receipt verification returns 200 OK');
    assert(verifyRes.body.success === true, 'Returns success: true');
    assert(verifyRes.body.data.isValid === true, 'Verification reports isValid: true');
    assert(verifyRes.body.data.status === 'PAID', 'Verification reports status: PAID');
    assert(verifyRes.body.data.receipt_no === '233689-SE', 'Returns matched receipt_no');
    assert(verifyRes.body.data.session.customer_name === 'Muhammad Salman', 'Returns customer name');

    console.log('\n--- SECTION 3: Fraud, Tampering & Replay Defenses ---');
    // Test 4: Tampered QR payload returns isValid: false & status: UNPAID
    const parts = receipt.raw_qr_payload.split('.');
    const tamperedPayload = Buffer.from(
      JSON.stringify({ sessionId: validSessionId, paidAmount: 10.00 })
    ).toString('base64url');
    const tamperedQr = `${parts[0]}.${tamperedPayload}.${parts[2]}`;

    const tamperedRes = await makeRequest(
      'POST',
      '/gate/verify-receipt',
      { raw_qr_payload: tamperedQr },
      { Authorization: `Bearer ${guardToken}` }
    );
    assert(tamperedRes.status === 200, 'Tampered QR returns 200 with rejection body');
    assert(tamperedRes.body.data.isValid === false, 'Tampered QR reports isValid: false');
    assert(tamperedRes.body.data.status === 'UNPAID', 'Tampered QR reports status: UNPAID');

    // Test 5: Unpaid session returns isValid: false & status: UNPAID
    const unpaidSessionId = `SE-UNPAID-999`;
    await db.collection('shopping_sessions').doc(unpaidSessionId).set({
      session_id: unpaidSessionId,
      customer_id: 'cust_unpaid',
      status: SESSION_STATUS.CART_LOCKED,
      payment_status: 'PENDING',
      total_amount: 3890.00,
    });
    // Forged QR claiming unpaid session
    const qrSecret = getSecret('RECEIPT_HMAC_SECRET', ['QR_HMAC_SECRET']);
    const forgedQr = createReceiptQrPayload(
      {
        sessionId: unpaidSessionId,
        receiptNo: 'UNPAID-999-SE',
        receiptToken: 'nonce_unpaid_1234',
        paidAmount: 3890.00,
        paidTimestamp: Math.floor(Date.now() / 1000),
      },
      qrSecret
    );
    const unpaidRes = await makeRequest(
      'POST',
      '/gate/verify-receipt',
      { raw_qr_payload: forgedQr },
      { Authorization: `Bearer ${guardToken}` }
    );
    assert(unpaidRes.body.data.isValid === false, 'Unpaid session returns isValid: false');
    assert(unpaidRes.body.data.status === 'UNPAID', 'Unpaid session returns status: UNPAID');

    console.log('\n--- SECTION 4: Turnstile Exit Clearing (SG-044) ---');
    // Test 6: Missing session_id validation
    const missingSessionRes = await makeRequest(
      'POST',
      '/gate/clear-exit',
      {},
      { Authorization: `Bearer ${guardToken}` }
    );
    assert(missingSessionRes.status === 400, 'Rejects missing session_id with 400');
    assert(missingSessionRes.body.error.code === 'VALIDATION_FAILED', 'Returns VALIDATION_FAILED');

    // Test 7: Non-existent session returns 404
    const nonExistentRes = await makeRequest(
      'POST',
      '/gate/clear-exit',
      { session_id: 'SE-DOES-NOT-EXIST-AU' },
      { Authorization: `Bearer ${guardToken}` }
    );
    assert(nonExistentRes.status === 404, 'Returns 404 for non-existent session');
    assert(nonExistentRes.body.error.code === 'SESSION_NOT_FOUND', 'Returns SESSION_NOT_FOUND');

    // Test 8: Attempting to clear exit on unpaid session returns 400
    const clearUnpaidRes = await makeRequest(
      'POST',
      '/gate/clear-exit',
      { session_id: unpaidSessionId },
      { Authorization: `Bearer ${guardToken}` }
    );
    assert(clearUnpaidRes.status === 400, 'Rejects exit clearance for unpaid session with 400');
    assert(clearUnpaidRes.body.error.code === 'SESSION_NOT_PAID', 'Returns SESSION_NOT_PAID');

    // Test 8b: Customer scans Gate Counter QR (POST /gate/check-in) -> visible on Gate Dashboard (GET /gate/sessions)
    const wrongOwner = await makeRequest('POST', '/gate/check-in',
      { session_id: validSessionId, gate_qr: 'SCANGO_GATE:GATE-01' },
      { Authorization: `Bearer ${guardToken}` });
    assert(wrongOwner.status === 403, 'A different account cannot submit this receipt');
    for (let i = 0; i < 52; i++) {
      await db.collection('shopping_sessions').doc('newer-' + i).set({
        start_time: nowIso, status: 'ACTIVE', session_id: 'newer-' + i,
      });
    }
    const checkInRes = await makeRequest(
      'POST',
      '/gate/check-in',
      { session_id: validSessionId, gate_qr: 'SCANGO_GATE:GATE-01' },
      { Authorization: `Bearer ${customerToken}` }
    );
    assert(checkInRes.status === 200, 'Customer gate check-in returns 200 OK');
    assert(checkInRes.body.data.gate_status === 'AT_GATE', 'Check-in marks gate_status AT_GATE');
    assert(checkInRes.body.data.gate_id === 'GATE-01', 'Check-in records gate_id GATE-01');

    const gateListRes = await makeRequest('GET', '/gate/sessions', null, { Authorization: `Bearer ${guardToken}` });
    assert(gateListRes.status === 200, 'Gate sessions list returns 200 OK');
    const checkedInRow = gateListRes.body.data.find(s => s.session_id === validSessionId);
    assert(Boolean(checkedInRow && checkedInRow.gate_status === 'AT_GATE'), 'Gate sessions list includes AT_GATE status');
    assert(Array.isArray(checkedInRow.items) && checkedInRow.items.length === 2, 'Gate sessions list includes itemized cart');

    assert(checkedInRow.receipt_no === receipt.receipt_no && checkedInRow.total_amount === 2530,
      'Gate receives the matching receipt and amount even outside the newest 50 starts');

    // Test 9: Clear exit on paid session
    const clear = () => makeRequest('POST', '/gate/clear-exit', { session_id: validSessionId },
      { Authorization: `Bearer ${guardToken}` });
    const simultaneous = await Promise.all([clear(), clear()]);
    assert(simultaneous.filter(r => r.status === 200).length === 1, 'Exactly one concurrent gate clears exit');
    const clearRes = simultaneous.find(r => r.status === 200);
    assert(clearRes.status === 200, 'Clear exit returns 200 OK');
    assert(clearRes.body.data.status === SESSION_STATUS.EXIT_CLEARED, 'Status updated to EXIT_CLEARED');
    assert(clearRes.body.data.cleared_by === guardUid, 'cleared_by records guard UID');
    assert(clearRes.body.data.is_redeemed === true, 'receipt marked as redeemed');
    assert(clearRes.body.data.exit_greeting.includes('Thank you'), 'Exit greeting returned');

    // Test 10: Verify persistence in Firestore
    const updatedSessionSnap = await db.collection('shopping_sessions').doc(validSessionId).get();
    const updatedSessionData = updatedSessionSnap.data();
    assert(updatedSessionData.status === SESSION_STATUS.EXIT_CLEARED, 'Firestore session has status EXIT_CLEARED');
    assert(updatedSessionData.receipt.is_redeemed === true, 'Firestore session receipt has is_redeemed: true');
    assert(updatedSessionData.cleared_by === guardUid, 'Firestore records cleared_by');

    // Test 11: Verify burned/redeemed token rejection (Replay protection)
    const replayVerifyRes = await makeRequest(
      'POST',
      '/gate/verify-receipt',
      { raw_qr_payload: receipt.raw_qr_payload },
      { Authorization: `Bearer ${guardToken}` }
    );
    assert(replayVerifyRes.body.data.isValid === false, 'Replayed receipt reports isValid: false');
    assert(replayVerifyRes.body.data.status === 'ALREADY_REDEEMED', 'Replayed receipt reports ALREADY_REDEEMED');

    // Test 12: Subsequent clear-exit on cleared session rejected
    const replayClearRes = await makeRequest(
      'POST',
      '/gate/clear-exit',
      { session_id: validSessionId },
      { Authorization: `Bearer ${guardToken}` }
    );
    assert(replayClearRes.status === 400, 'Subsequent clear-exit returns 400');
    assert(replayClearRes.body.error.code === 'EXIT_ALREADY_CLEARED', 'Returns EXIT_ALREADY_CLEARED code');

    console.log(`\n================================================================`);
    console.log(`SUMMARY: ${passed} passed, ${failed} failed`);
    console.log(`================================================================\n`);

    server.close();
    if (failed > 0) process.exit(1);
    process.exit(0);
  } catch (err) {
    console.error('Test execution fatal error:', err);
    server.close();
    process.exit(1);
  }
}

runTests();
