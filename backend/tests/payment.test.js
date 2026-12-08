const http = require('http');
const app = require('../src/app');
const { db, auth } = require('../src/config/firebase');
const { SESSION_STATUS } = require('../src/constants/sessionStatus');
const { createHmacSha256 } = require('../src/utils/cryptoHelper');

/**
 * Automated Integration Test Suite for SG-031:
 * JazzCash / EasyPaisa API Integration & Webhook Processing
 */
async function runTests() {
  console.log('\n================================================================');
  console.log('🚀 RUNNING SG-031 ONLINE PAYMENT & IPN WEBHOOK INTEGRATION TESTS');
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

  // Pre-seed test users
  const customerA = {
    uid: 'cust_pay_user_01',
    email: 'salman.pay@example.com',
    role: 'CUSTOMER',
    full_name: 'Muhammad Salman',
  };
  const customerB = {
    uid: 'cust_pay_user_02',
    email: 'hassan.pay@example.com',
    role: 'CUSTOMER',
    full_name: 'Hassan Tariq',
  };
  const cashierStaff = {
    uid: 'staff_cashier_pay_01',
    email: 'cashier.pay@scango.pk',
    role: 'CASHIER',
    full_name: 'Staff Cashier',
  };

  await db.collection('users').doc(customerA.uid).set(customerA);
  await db.collection('users').doc(customerB.uid).set(customerB);
  await db.collection('users').doc(cashierStaff.uid).set(cashierStaff);

  await auth.setCustomUserClaims(customerA.uid, { role: 'CUSTOMER' });
  await auth.setCustomUserClaims(customerB.uid, { role: 'CUSTOMER' });
  await auth.setCustomUserClaims(cashierStaff.uid, { role: 'CASHIER' });

  const tokenCustomerA = customerA.uid;
  const tokenCustomerB = customerB.uid;
  const tokenCashier = cashierStaff.uid;

  // Seed sample shopping sessions
  const activeSessionId = 'SE-PAY-ACTIVE-AU';
  await db.collection('shopping_sessions').doc(activeSessionId).set({
    session_id: activeSessionId,
    customer_uid: customerA.uid,
    customer_name: customerA.full_name,
    status: SESSION_STATUS.ACTIVE,
    subtotal: 1000.0,
    tax_amount: 180.0,
    total_amount: 1180.0,
    items: [
      { barcode: '8964000101114', name: 'Shan Biryani Masala', quantity: 2, unit_price: 500, line_total: 1000 },
    ],
    is_locked: false,
    created_at: new Date().toISOString(),
  });

  const pendingSessionId = 'SE-PAY-PENDING-AU';
  await db.collection('shopping_sessions').doc(pendingSessionId).set({
    session_id: pendingSessionId,
    customer_uid: customerA.uid,
    customer_name: customerA.full_name,
    status: SESSION_STATUS.PENDING_PAYMENT,
    subtotal: 2500.0,
    tax_amount: 450.0,
    total_amount: 2950.0,
    currency: 'PKR',
    items: [
      { barcode: '8964000123456', name: 'Keratin Creamy Hair Mask', quantity: 1, unit_price: 2500, line_total: 2500 },
    ],
    is_locked: true,
    created_at: new Date().toISOString(),
  });

  const paidSessionId = 'SE-PAY-PAID-AU';
  await db.collection('shopping_sessions').doc(paidSessionId).set({
    session_id: paidSessionId,
    customer_uid: customerA.uid,
    customer_name: customerA.full_name,
    status: SESSION_STATUS.PAID,
    subtotal: 500.0,
    tax_amount: 90.0,
    total_amount: 590.0,
    items: [{ barcode: '8964000301019', name: 'Olpers Milk', quantity: 2, unit_price: 250, line_total: 500 }],
    is_locked: true,
    created_at: new Date().toISOString(),
  });

  try {
    // ----------------------------------------------------
    // TEST 1: Unauthenticated request rejected (401)
    // ----------------------------------------------------
    console.log('[TEST] Test 1: POST /payments/online/initiate without Auth token');
    const res1 = await makeRequest('POST', '/payments/online/initiate', {
      session_id: pendingSessionId,
      gateway: 'JAZZCASH',
      mobile_number: '03221234141',
    });
    if (res1.status !== 401 || res1.body.error?.code !== 'AUTH_TOKEN_MISSING') {
      throw new Error(`Expected 401 AUTH_TOKEN_MISSING, got ${res1.status}: ${JSON.stringify(res1.body)}`);
    }
    console.log('✅ Test 1 PASSED: 401 AUTH_TOKEN_MISSING on unauthenticated payment initiation.');

    // ----------------------------------------------------
    // TEST 2: Role RBAC Guard (403 for non-CUSTOMER role)
    // ----------------------------------------------------
    console.log('[TEST] Test 2: Role RBAC Guard (Cashier calling payment initiation)');
    const res2 = await makeRequest(
      'POST',
      '/payments/online/initiate',
      { session_id: pendingSessionId, gateway: 'JAZZCASH', mobile_number: '03221234141' },
      { Authorization: `Bearer ${tokenCashier}` }
    );
    if (res2.status !== 403 || res2.body.error?.code !== 'FORBIDDEN_INSUFFICIENT_PERMISSIONS') {
      throw new Error(`Expected 403 FORBIDDEN_INSUFFICIENT_PERMISSIONS, got ${res2.status}`);
    }
    console.log('✅ Test 2 PASSED: 403 FORBIDDEN on unauthorized role.');

    // ----------------------------------------------------
    // TEST 3: Input validation (Missing fields & invalid gateway)
    // ----------------------------------------------------
    console.log('[TEST] Test 3: Input validation for missing gateway & invalid phone');
    const res3a = await makeRequest(
      'POST',
      '/payments/online/initiate',
      { session_id: pendingSessionId },
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    if (res3a.status !== 400 || res3a.body.error?.code !== 'VALIDATION_FAILED') {
      throw new Error(`Expected 400 VALIDATION_FAILED, got ${res3a.status}`);
    }

    const res3b = await makeRequest(
      'POST',
      '/payments/online/initiate',
      { session_id: pendingSessionId, gateway: 'BITCOIN', mobile_number: '03221234141' },
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    if (res3b.status !== 400 || res3b.body.error?.code !== 'INVALID_GATEWAY') {
      throw new Error(`Expected 400 INVALID_GATEWAY, got ${res3b.status}`);
    }

    const res3c = await makeRequest(
      'POST',
      '/payments/online/initiate',
      { session_id: pendingSessionId, gateway: 'JAZZCASH', mobile_number: '123' },
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    if (res3c.status !== 400 || res3c.body.error?.code !== 'INVALID_PHONE_NUMBER') {
      throw new Error(`Expected 400 INVALID_PHONE_NUMBER, got ${res3c.status}`);
    }
    console.log('✅ Test 3 PASSED: Input validations for gateway, parameters, and phone format enforced.');

    // ----------------------------------------------------
    // TEST 4: Cross-customer tampering prevention (403)
    // ----------------------------------------------------
    console.log('[TEST] Test 4: Cross-customer session payment tampering');
    const res4 = await makeRequest(
      'POST',
      '/payments/online/initiate',
      { session_id: pendingSessionId, gateway: 'JAZZCASH', mobile_number: '03459876543' },
      { Authorization: `Bearer ${tokenCustomerB}` }
    );
    if (res4.status !== 403 || res4.body.error?.code !== 'FORBIDDEN_SESSION_ACCESS') {
      throw new Error(`Expected 403 FORBIDDEN_SESSION_ACCESS, got ${res4.status}`);
    }
    console.log('✅ Test 4 PASSED: 403 FORBIDDEN on cross-customer session payment.');

    // ----------------------------------------------------
    // TEST 5: Cart not frozen validation (400)
    // ----------------------------------------------------
    console.log('[TEST] Test 5: Cannot pay on ACTIVE session without freeze');
    const res5 = await makeRequest(
      'POST',
      '/payments/online/initiate',
      { session_id: activeSessionId, gateway: 'JAZZCASH', mobile_number: '03221234141' },
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    if (res5.status !== 400 || res5.body.error?.code !== 'CART_NOT_FROZEN') {
      throw new Error(`Expected 400 CART_NOT_FROZEN, got ${res5.status}: ${JSON.stringify(res5.body)}`);
    }
    console.log('✅ Test 5 PASSED: 400 CART_NOT_FROZEN strictly requires cart validation & freeze prior to payment.');

    // ----------------------------------------------------
    // TEST 6: Session already PAID rejection (400)
    // ----------------------------------------------------
    console.log('[TEST] Test 6: Rejection of payment on already PAID session');
    const res6 = await makeRequest(
      'POST',
      '/payments/online/initiate',
      { session_id: paidSessionId, gateway: 'JAZZCASH', mobile_number: '03221234141' },
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    if (res6.status !== 400 || res6.body.error?.code !== 'SESSION_ALREADY_PAID') {
      throw new Error(`Expected 400 SESSION_ALREADY_PAID, got ${res6.status}`);
    }
    console.log('✅ Test 6 PASSED: 400 SESSION_ALREADY_PAID prevents duplicate payment attempts.');

    // ----------------------------------------------------
    // TEST 7: Valid JazzCash payment initiation (200)
    // ----------------------------------------------------
    console.log('[TEST] Test 7: Valid JazzCash Direct Debit payment initiation');
    const res7 = await makeRequest(
      'POST',
      '/payments/online/initiate',
      {
        session_id: pendingSessionId,
        gateway: 'JAZZCASH',
        mobile_number: '0322-1234141',
        cnic_last4: '1234',
      },
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    if (res7.status !== 200 || !res7.body.success) {
      throw new Error(`Expected 200 OK, got ${res7.status}: ${JSON.stringify(res7.body)}`);
    }
    const jcData = res7.body.data;
    if (!jcData.transaction_id.startsWith('TXN-JC-') || jcData.amount !== 2950 || !jcData.signature) {
      throw new Error(`Invalid payment initiation response payload: ${JSON.stringify(jcData)}`);
    }

    // Verify transaction document created in Firestore
    const txnSnap = await db.collection('transactions').doc(jcData.transaction_id).get();
    if (!txnSnap.exists || txnSnap.data().status !== 'INITIATED') {
      throw new Error('Transaction record not created or status not INITIATED in /transactions');
    }
    console.log(`✅ Test 7 PASSED: JazzCash payment initiated with TXN ID: ${jcData.transaction_id} and HMAC signature.`);

    // ----------------------------------------------------
    // TEST 8: Valid EasyPaisa payment initiation (200)
    // ----------------------------------------------------
    console.log('[TEST] Test 8: Valid EasyPaisa Direct Debit payment initiation');
    const res8 = await makeRequest(
      'POST',
      '/payments/online/initiate',
      {
        session_id: pendingSessionId,
        gateway: 'EASYPAISA',
        mobile_number: '+923459876543',
      },
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    if (res8.status !== 200 || !res8.body.data.transaction_id.startsWith('TXN-EP-')) {
      throw new Error(`Expected 200 with TXN-EP prefix, got ${JSON.stringify(res8.body)}`);
    }
    const epTxnId = res8.body.data.transaction_id;
    console.log(`✅ Test 8 PASSED: EasyPaisa payment initiated with TXN ID: ${epTxnId}.`);

    // ----------------------------------------------------
    // TEST 9: Webhook signature tampering rejection (401)
    // ----------------------------------------------------
    console.log('[TEST] Test 9: Webhook IPN with tampered signature rejected');
    const res9 = await makeRequest('POST', '/payments/online/webhook', {
      transaction_id: jcData.transaction_id,
      session_id: pendingSessionId,
      status: 'SUCCESS',
      amount: 2950, signature: 'tampered_invalid_hex_signature',
    });
    if (res9.status !== 401 || res9.body.error?.code !== 'INVALID_SIGNATURE') {
      throw new Error(`Expected 401 INVALID_SIGNATURE, got ${res9.status}: ${JSON.stringify(res9.body)}`);
    }
    console.log('✅ Test 9 PASSED: 401 INVALID_SIGNATURE strictly prevents forged IPN webhooks.');

    // ----------------------------------------------------
    // TEST 10: Successful Webhook transitions session to PAID (200)
    // ----------------------------------------------------
    console.log('[TEST] Test 10: Valid Signed Webhook transitions session to PAID');
    const validSignPayload = JSON.stringify([jcData.transaction_id, pendingSessionId, 2950, 'JAZZCASH', 'SUCCESS', 'GW-JAZZCASH-REF-88771']);
    const validSignature = createHmacSha256(validSignPayload, process.env.JAZZCASH_INTEGRITY_SALT || 'jazzcash_salt_key_99182');

    const res10 = await makeRequest('POST', '/payments/online/webhook', {
      transaction_id: jcData.transaction_id,
      session_id: pendingSessionId,
      status: 'SUCCESS',
      amount: 2950,
      signature: validSignature,
      gateway_ref: 'GW-JAZZCASH-REF-88771',
    });

    if (res10.status !== 200 || res10.body.data.status !== SESSION_STATUS.PAID) {
      throw new Error(`Expected 200 PAID, got ${res10.status}: ${JSON.stringify(res10.body)}`);
    }

    // Verify session state updated in Firestore
    const updatedSessionSnap = await db.collection('shopping_sessions').doc(pendingSessionId).get();
    const updatedSession = updatedSessionSnap.data();
    if (updatedSession.status !== SESSION_STATUS.PAID || updatedSession.payment_status !== 'PAID') {
      throw new Error(`Session document not transitioned to PAID: ${JSON.stringify(updatedSession)}`);
    }

    // Verify transaction document updated to COMPLETED
    const updatedTxnSnap = await db.collection('transactions').doc(jcData.transaction_id).get();
    if (updatedTxnSnap.data().status !== 'COMPLETED') {
      throw new Error(`Transaction document status not COMPLETED: ${JSON.stringify(updatedTxnSnap.data())}`);
    }
    console.log('✅ Test 10 PASSED: Session atomically transitioned to PAID with audit log.');

    // ----------------------------------------------------
    // TEST 11: Idempotent Webhook on already PAID session (200)
    // ----------------------------------------------------
    console.log('[TEST] Test 11: Idempotent duplicate webhook handling');
    const res11 = await makeRequest('POST', '/payments/online/webhook', {
      transaction_id: jcData.transaction_id,
      session_id: pendingSessionId,
      status: 'SUCCESS', amount: 2950, gateway_ref: 'GW-JAZZCASH-REF-88771',
      signature: validSignature,
    });
    if (res11.status !== 200 || res11.body.data.is_idempotent !== true) {
      throw new Error(`Expected 200 with is_idempotent: true, got ${JSON.stringify(res11.body)}`);
    }
    console.log('✅ Test 11 PASSED: Idempotent duplicate webhook safely handled without data drift.');

    // ----------------------------------------------------
    // TEST 12: Failed Webhook handling (does NOT transition session to PAID)
    // ----------------------------------------------------
    console.log('[TEST] Test 12: Failed Webhook callback handling');
    const epSignPayload = JSON.stringify([epTxnId, pendingSessionId, 2950, 'EASYPAISA', 'FAILED', epTxnId]);
    const epSignature = createHmacSha256(epSignPayload, process.env.EASYPAISA_HASH_KEY || 'easypaisa_secret_hash_2026');

    const res12 = await makeRequest('POST', '/payments/online/webhook', {
      transaction_id: epTxnId,
      session_id: pendingSessionId,
      status: 'FAILED',
      amount: 2950, signature: epSignature,
      error_message: 'Insufficient customer balance',
    });
    if (res12.status !== 200 || res12.body.data.status !== 'FAILED') {
      throw new Error(`Expected 200 with status: FAILED, got ${JSON.stringify(res12.body)}`);
    }

    const epTxnSnap = await db.collection('transactions').doc(epTxnId).get();
    if (epTxnSnap.data().status !== 'FAILED') {
      throw new Error('Transaction status not updated to FAILED');
    }
    console.log('✅ Test 12 PASSED: Payment failure handled gracefully and recorded in audit log.');

    // ----------------------------------------------------
    // TEST 13: Query Transaction Status
    // ----------------------------------------------------
    console.log('[TEST] Test 13: GET /payments/status/:transaction_id');
    const res13 = await makeRequest(
      'GET',
      `/payments/status/${jcData.transaction_id}`,
      null,
      { Authorization: `Bearer ${tokenCustomerA}` }
    );
    if (res13.status !== 200 || res13.body.data.transaction_status !== 'COMPLETED') {
      throw new Error(`Expected 200 COMPLETED, got ${JSON.stringify(res13.body)}`);
    }

    // Cross-customer query blocked (403)
    const res13b = await makeRequest(
      'GET',
      `/payments/status/${jcData.transaction_id}`,
      null,
      { Authorization: `Bearer ${tokenCustomerB}` }
    );
    if (res13b.status !== 403 || res13b.body.error?.code !== 'FORBIDDEN_TRANSACTION_ACCESS') {
      throw new Error(`Expected 403 FORBIDDEN_TRANSACTION_ACCESS, got ${res13b.status}`);
    }
    console.log('✅ Test 13 PASSED: Transaction status query accessible to owner and protected from other users.');

    console.log('\n================================================================');
    console.log('🎉 ALL SG-031 JAZZCASH / EASYPAISA ONLINE PAYMENT TESTS PASSED! (13/13)');
    console.log('================================================================\n');
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error('\n❌ TEST RUNNER TERMINATED WITH FAILURE:');
  console.error(err);
  process.exit(1);
});
