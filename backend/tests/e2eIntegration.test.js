process.env.NODE_ENV = 'test';
process.env.USE_MOCK_DB = 'true';
const http = require('http');
const app = require('../src/app');
const { db, auth } = require('../src/config/firebase');
const { SESSION_STATUS } = require('../src/constants/sessionStatus');
const { AUDIT_EVENT_TYPE } = require('../src/constants/auditEvents');
const seedProducts = require('../scripts/seedProducts');

/**
 * End-to-End Automated Integration Test Suite (SG-051)
 * Epic: EPIC-18 Quality Assurance & Load Testing
 * References:
 * - docs/FEATURE_TICKETS.md (SG-051)
 * - docs/PRD.md Section 8 (Lifecycle) & Section 14 (Business Rules: 18% GST, Rounding)
 * - docs/TECHNICAL_ARCHITECTURE.md (End-to-End Flow & Cryptographic Receipts)
 * - docs/SECURITY_AND_ACCESS.md (RBAC, Audit Logging, Anomaly Alerts)
 *
 * Simulates the complete customer journey across all system components:
 * 1. Customer registration & authentication profile setup (/api/v1/auth/register-profile)
 * 2. Shopping session initiation (/api/v1/sessions/start)
 * 3. Barcode scanning & item additions: 3 distinct retail products (/api/v1/sessions/:id/items)
 * 4. Cart quantity adjustment & tax calculation verification (18% GST + round half up)
 * 5. Checkout validation & cart freeze (/api/v1/checkout/validate)
 * 6. Multi-channel payment execution:
 *    - Workflow A: Digital Wallet Payment (JazzCash sandbox rail -> IMMEDIATE PAID)
 *    - Workflow B: Cash Counter Payment (Cash OTP -> Cashier Verification -> PAID)
 * 7. Cryptographic QR receipt generation & verification (HMAC-SHA256 signature)
 * 8. Loss Prevention Gate Guard scan verification (/api/v1/gate/verify-receipt)
 * 9. Physical Turnstile Exit Clearance (/api/v1/gate/clear-exit -> EXIT_CLEARED)
 * 10. Secondary replay attack rejection & security anomaly logging (REPLAY_EXIT_ATTEMPT)
 * 11. Manager Dashboard metrics & audit trail reconciliation (/api/v1/manager/metrics & /api/v1/manager/audit-logs)
 */
async function runE2ETests() {
  console.log('\n================================================================');
  console.log('🚀 RUNNING SG-051: END-TO-END AUTOMATED INTEGRATION TEST SUITE');
  console.log('================================================================\n');

  // 1. Seed deterministic products for test execution
  await db.collection('products').doc('8964000101114').set({
    barcode: '8964000101114',
    name: 'Shan Biryani Masala 50g',
    category: 'Spices & Recipe Mixes',
    price: 130.0,
    unit_price: 130.0,
    tax_rate: 0.18,
    stock_quantity: 100,
    unit: 'pack',
    is_active: true,
  });

  await db.collection('products').doc('8964000301019').set({
    barcode: '8964000301019',
    name: "Olper's Full Cream Milk 1L",
    category: 'Dairy & Eggs',
    price: 280.0,
    unit_price: 280.0,
    tax_rate: 0,
    stock_quantity: 100,
    unit: 'tetra pack',
    is_active: true,
  });

  await db.collection('products').doc('8964000401016').set({
    barcode: '8964000401016',
    name: 'Tapal Danedar Black Tea 450g',
    category: 'Beverages',
    price: 650.0,
    unit_price: 650.0,
    tax_rate: 0.18,
    stock_quantity: 100,
    unit: 'box',
    is_active: true,
  });

  await db.collection('products').doc('8964000201012').set({
    barcode: '8964000201012',
    name: 'National Tomato Ketchup 500g',
    category: 'Condiments & Sauces',
    price: 320.0,
    unit_price: 320.0,
    tax_rate: 0.18,
    stock_quantity: 100,
    unit: 'bottle',
    is_active: true,
  });

  await db.collection('products').doc('8964000601010').set({
    barcode: '8964000601010',
    name: "Mitchell's Mango Jam 450g",
    category: 'Breakfast & Spreads',
    price: 380.0,
    unit_price: 380.0,
    tax_rate: 0,
    stock_quantity: 100,
    unit: 'jar',
    is_active: true,
  });

  // 2. Start HTTP server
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
            resolve({
              status: res.statusCode,
              headers: res.headers,
              body: parsed,
            });
          });
        }
      );

      req.on('error', reject);
      if (reqBody) req.write(reqBody);
      req.end();
    });
  }

  function authHeaders(user) {
    return {
      'Authorization': `Bearer ${user.uid}`,
      'x-mock-uid': user.uid,
      'x-mock-role': user.role,
    };
  }

  // Pre-configured Identities for RBAC
  const CUSTOMER_DIGITAL = {
    uid: 'e2e_cust_digital_901',
    email: 'bilal.digital@example.com',
    fullName: 'Bilal Digital Shopper',
    role: 'CUSTOMER',
  };

  const CUSTOMER_CASH = {
    uid: 'e2e_cust_cash_902',
    email: 'zain.cash@example.com',
    fullName: 'Zain Cash Shopper',
    role: 'CUSTOMER',
  };

  const CASHIER = {
    uid: 'e2e_cashier_staff_101',
    email: 'cashier.e2e@mart.pk',
    role: 'CASHIER',
  };

  const GUARD = {
    uid: 'e2e_guard_staff_201',
    email: 'guard.e2e@mart.pk',
    role: 'GATE_GUARD',
  };

  const MANAGER = {
    uid: 'e2e_manager_staff_301',
    email: 'manager.e2e@mart.pk',
    role: 'STORE_MANAGER',
  };

  let passedTests = 0;
  function assert(condition, message) {
    if (!condition) {
      console.error(`❌ FAILED: ${message}`);
      throw new Error(`Assertion failed: ${message}`);
    }
    passedTests++;
    console.log(`✅ PASSED: ${message}`);
  }

  try {
    // -------------------------------------------------------------------------
    // STEP 1: Customer Profile Setup
    // -------------------------------------------------------------------------
    console.log('\n--- [STAGE 1: Customer Profile Registration & Auth] ---');
    // Set custom claims for mock auth token verification
    await auth.setCustomUserClaims(CUSTOMER_DIGITAL.uid, { role: 'CUSTOMER' });
    await auth.setCustomUserClaims(CUSTOMER_CASH.uid, { role: 'CUSTOMER' });
    await auth.setCustomUserClaims(CASHIER.uid, { role: 'CASHIER' });
    await auth.setCustomUserClaims(GUARD.uid, { role: 'GATE_GUARD' });
    await auth.setCustomUserClaims(MANAGER.uid, { role: 'STORE_MANAGER' });

    const rate = { name: 'Standard', rate: 0.1, enabled: true };
    const denied = await makeRequest('POST', '/tax-rates', rate, authHeaders(CASHIER));
    assert(denied.status === 403, 'Cashiers cannot create rates');
    const created = await makeRequest('POST', '/tax-rates', rate, authHeaders(MANAGER));
    assert(created.status === 201, 'Manager created a tax rate');
    const rateId = created.body.data.rate.id;
    const ratePath = '/tax-rates/' + rateId;
    const assigned = await makeRequest('PUT', '/products/8964000201012', { tax_rate_id: rateId }, authHeaders(MANAGER));
    assert(assigned.status === 200, 'Manager assigned rate to ketchup');
    const changed = await makeRequest('PUT', ratePath, { ...rate, rate: 0.18 }, authHeaders(MANAGER));
    assert(changed.status === 200, 'Manager changed assigned rate to 18%');

    const regDigital = await makeRequest(
      'POST',
      '/auth/register-profile',
      {
        uid: CUSTOMER_DIGITAL.uid,
        email: CUSTOMER_DIGITAL.email,
        full_name: CUSTOMER_DIGITAL.fullName,
        phone: '03001234567',
      },
      authHeaders(CUSTOMER_DIGITAL)
    );
    assert(regDigital.status === 201, 'Customer Digital profile registered successfully (201)');

    const regCash = await makeRequest(
      'POST',
      '/auth/register-profile',
      {
        uid: CUSTOMER_CASH.uid,
        email: CUSTOMER_CASH.email,
        full_name: CUSTOMER_CASH.fullName,
        phone: '03009876543',
      },
      authHeaders(CUSTOMER_CASH)
    );
    assert(regCash.status === 201, 'Customer Cash profile registered successfully (201)');

    // -------------------------------------------------------------------------
    // WORKFLOW 1: DIGITAL CHECKOUT JOURNEY (JAZZCASH -> PAID -> EXIT)
    // -------------------------------------------------------------------------
    console.log('\n--- [STAGE 2: Workflow A - Digital Self-Checkout Journey] ---');

    // 2.1 Start Shopping Session
    const startSessionDigital = await makeRequest(
      'POST',
      '/sessions/start',
      { store_id: 'STORE-ISB-01' },
      authHeaders(CUSTOMER_DIGITAL)
    );
    assert(startSessionDigital.status === 201, 'Digital shopper session created (201)');
    const digitalSessionId = startSessionDigital.body.data.session.session_id;
    assert(startSessionDigital.body.data.session.status === SESSION_STATUS.ACTIVE, 'Session is in ACTIVE state');

    // 2.2 Barcode Scans & Cart Additions (3 retail products)
    // Product 1: Olper's Milk 1L (8964000301019, PKR 280)
    const add1 = await makeRequest(
      'POST',
      `/sessions/${digitalSessionId}/items`,
      { barcode: '8964000301019', quantity: 2 },
      authHeaders(CUSTOMER_DIGITAL)
    );
    assert(add1.status === 200, 'Product 1 (Olpers Milk x 2) scanned and added to cart');

    // Product 2: Shan Biryani Masala 50g (8964000101114, PKR 130)
    const scan = await makeRequest('GET', '/products/8964000101114');
    assert(scan.status === 200, 'Scanner resolved the live catalogue record');
    const scannedProduct = scan.body.data.product;
    const add2 = await makeRequest(
      'POST',
      `/sessions/${digitalSessionId}/items`,
      { barcode: scannedProduct.barcode, quantity: 1, expected_unit_price: scannedProduct.price },
      authHeaders(CUSTOMER_DIGITAL)
    );
    assert(add2.status === 200, 'Product 2 (Shan Biryani Masala x 1) scanned and added to cart');

    // Product 3: Tapal Danedar Tea 450g (8964000401016, PKR 650)
    const add3 = await makeRequest(
      'POST',
      `/sessions/${digitalSessionId}/items`,
      { barcode: '8964000401016', quantity: 1 },
      authHeaders(CUSTOMER_DIGITAL)
    );
    assert(add3.status === 200, 'Product 3 (Tapal Danedar Tea x 1) scanned and added to cart');

    // 2.3 Verify item-only cart totals
    // Subtotal = (2 * 280) + (1 * 130) + (1 * 650) = 560 + 130 + 650 = 1340 PKR
    // Total = 1340 + 0 = 1340 PKR
    const cartData = add3.body.data;
    assert(cartData.items_count === 4, `Total items count is 4 (2+1+1), got ${cartData.items_count}`);
    assert(cartData.items.length === 3, 'Cart contains exactly 3 distinct items');
    assert(cartData.subtotal === 1221.02, `Subtotal is correct: PKR ${cartData.subtotal}`);
    assert(cartData.tax_amount === 118.98, `Included tax: PKR ${cartData.tax_amount}`);
    assert(cartData.total_amount === 1340, `Total amount matches: PKR ${cartData.total_amount}`);

    // 2.4 Checkout Freeze & Validation
    const valDigital = await makeRequest(
      'POST',
      '/checkout/validate',
      { session_id: digitalSessionId },
      authHeaders(CUSTOMER_DIGITAL)
    );
    assert(valDigital.status === 200, 'Checkout validation successful and cart frozen (PENDING_PAYMENT)');
    const scannedLine = valDigital.body.data.items.find(item => item.barcode === scannedProduct.barcode);
    assert(scannedLine?.unit_price === scannedProduct.price && scannedLine.name === scannedProduct.name,
      'Frozen checkout contains the scanned product at its displayed catalogue price');
    assert(valDigital.body.data.status === SESSION_STATUS.PENDING_PAYMENT, 'Session transitioned to PENDING_PAYMENT');
    assert(valDigital.body.data.is_locked === true, 'Session cart is locked');

    // Verify item modification during freeze is rejected
    const tamperCart = await makeRequest(
      'POST',
      `/sessions/${digitalSessionId}/items`,
      { barcode: '8964000301019', quantity: 1 },
      authHeaders(CUSTOMER_DIGITAL)
    );
    assert(tamperCart.status === 400, 'Cart item addition blocked while session is locked in PENDING_PAYMENT');

    // 2.5 Digital Payment via Instant Sandbox Rail (JazzCash simulation)
    const payDigital = await makeRequest(
      'POST',
      '/payments/sandbox/instant-pay',
      {
        session_id: digitalSessionId,
        gateway: 'JAZZCASH',
        mobile_number: '03001234567',
        outcome: 'SUCCESS',
      },
      authHeaders(CUSTOMER_DIGITAL)
    );
    assert(payDigital.status === 200, 'JazzCash payment processed successfully (200)');
    assert(payDigital.body.data.session_status === SESSION_STATUS.PAID, 'Session state transitioned to PAID');
    assert(payDigital.body.data.transaction_id.startsWith('TXN-'), 'Valid transaction reference generated');

    // 2.6 Cryptographic QR Receipt Generation & Signature Verification
    const receiptRes = await makeRequest(
      'GET',
      `/receipts/${digitalSessionId}`,
      null,
      authHeaders(CUSTOMER_DIGITAL)
    );
    assert(receiptRes.status === 200, 'Cryptographic QR receipt retrieved successfully (200)');
    const receiptData = receiptRes.body.data;
    assert(receiptData.raw_qr_payload, 'QR payload exists');
    assert(receiptData.receipt_no, 'Receipt number exists');
    assert(receiptData.is_redeemed === false, 'Receipt initialized to unredeemed');

    // 2.7 Gate Guard Verification at Loss Prevention Turnstile
    const guardVerify = await makeRequest(
      'POST',
      '/gate/verify-receipt',
      {
        raw_qr_payload: receiptData.raw_qr_payload,
      },
      authHeaders(GUARD)
    );
    assert(guardVerify.status === 200, 'Gate guard receipt verification succeeded (200)');
    assert(guardVerify.body.data.isValid === true, 'Receipt verification returned isValid: true');
    assert(guardVerify.body.data.status === 'PAID', 'Receipt verified as PAID for turnstile clearance');

    // 2.8 Gate Guard Physical Exit Clearance
    const clearExit = await makeRequest(
      'POST',
      '/gate/clear-exit',
      {
        session_id: digitalSessionId,
      },
      authHeaders(GUARD)
    );
    assert(clearExit.status === 200, 'Gate turnstile clearance approved (200)');
    assert(clearExit.body.data.status === SESSION_STATUS.EXIT_CLEARED, 'Session finalized to EXIT_CLEARED');
    assert(clearExit.body.data.is_redeemed === true, 'Receipt marked redeemed');

    // 2.9 Secondary Replay Attack Defense (Re-scan of Redeemed Receipt)
    const replayScan = await makeRequest(
      'POST',
      '/gate/verify-receipt',
      {
        raw_qr_payload: receiptData.raw_qr_payload,
      },
      authHeaders(GUARD)
    );
    assert(replayScan.status === 200, 'Gate guard endpoint responds 200 with negative verification');
    assert(replayScan.body.data.isValid === false, 'Replayed receipt reports isValid: false');
    assert(replayScan.body.data.status === 'ALREADY_REDEEMED', 'Status reports ALREADY_REDEEMED');

    // -------------------------------------------------------------------------
    // WORKFLOW 2: HYBRID CASH CHECKOUT JOURNEY (CASH OTP -> CASHIER -> EXIT)
    // -------------------------------------------------------------------------
    console.log('\n--- [STAGE 3: Workflow B - Hybrid Cash Checkout & Cashier Journey] ---');

    // 3.1 Start Cash Shopper Session
    const startSessionCash = await makeRequest(
      'POST',
      '/sessions/start',
      { store_id: 'STORE-ISB-01' },
      authHeaders(CUSTOMER_CASH)
    );
    assert(startSessionCash.status === 201, 'Cash shopper session created (201)');
    const cashSessionId = startSessionCash.body.data.session.session_id;

    // 3.2 Scan 2 Products
    // Product: National Tomato Ketchup 500g (8964000201012, PKR 320 x 2 = 640 PKR)
    await makeRequest(
      'POST',
      `/sessions/${cashSessionId}/items`,
      { barcode: '8964000201012', quantity: 2 },
      authHeaders(CUSTOMER_CASH)
    );
    // Product: Mitchell's Mango Jam 450g (8964000601010, PKR 380 x 1 = 380 PKR)
    const addCash2 = await makeRequest(
      'POST',
      `/sessions/${cashSessionId}/items`,
      { barcode: '8964000601010', quantity: 1 },
      authHeaders(CUSTOMER_CASH)
    );
    // Subtotal: 640 + 380 = 1020 PKR. Total: 1020 PKR.
    assert(addCash2.body.data.subtotal === 922.37, 'Cash cart net subtotal is PKR 922.37');
    assert(addCash2.body.data.tax_amount === 97.63, 'Cash cart included tax is PKR 97.63');
    assert(addCash2.body.data.total_amount === 1020, 'Cash cart grand total is PKR 1020');

    // 3.3 Validate Checkout & Freeze
    const valCash = await makeRequest(
      'POST',
      '/checkout/validate',
      { session_id: cashSessionId },
      authHeaders(CUSTOMER_CASH)
    );
    assert(valCash.status === 200, 'Cash cart successfully frozen in PENDING_PAYMENT');
    assert(valCash.body.data.status === SESSION_STATUS.PENDING_PAYMENT, 'Session state transitioned to PENDING_PAYMENT');

    assert(valCash.body.data.tax_amount === 97.63 && valCash.body.data.total_amount === 1020,
      'Checkout preserved mixed basket totals');
    await makeRequest('PUT', ratePath, { ...rate, enabled: false }, authHeaders(MANAGER));
    const lookup = await makeRequest('GET', '/cashier/lookup/' + cashSessionId, null, authHeaders(CASHIER));
    const bill = lookup.body.data?.session ?? lookup.body.data;
    assert(bill.tax_amount === 97.63 && bill.total_amount === 1020, 'Cashier displays frozen total after rate disabled');
    const product = await makeRequest('GET', '/products/8964000201012');
    assert(product.body.data.product.tax_rate === 0, 'Disabled rate applies zero to future purchases');

    // 3.4 Request Cash OTP from Customer Device
    const otpRes = await makeRequest(
      'POST',
      '/payments/cash/request-otp',
      { session_id: cashSessionId },
      authHeaders(CUSTOMER_CASH)
    );
    assert(otpRes.status === 200, 'Cash OTP generated successfully (200)');
    const otpCode = otpRes.body.data.otp_code;
    assert(otpCode && otpCode.length === 4, `4-digit OTP code received: ${otpCode}`);

    // 3.5 Cashier Workstation Settlement (Tendered PKR 1500 -> Change PKR 480)
    const cashierVerify = await makeRequest(
      'POST',
      '/cashier/verify-payment',
      {
        session_id: cashSessionId,
        otp_code: otpCode,
        cash_received: 1500,
      },
      authHeaders(CASHIER)
    );
    assert(cashierVerify.status === 200, 'Cashier verified OTP and settled cash payment (200)');
    assert(cashierVerify.body.data.status === SESSION_STATUS.PAID, 'Cash session transitioned to PAID');
    assert(cashierVerify.body.data.change_returned === 480, `Change accurately computed: PKR ${cashierVerify.body.data.change_returned}`);

    // 3.6 Cash Session Gate Clearance
    const receiptCashRes = await makeRequest(
      'GET',
      `/receipts/${cashSessionId}`,
      null,
      authHeaders(CUSTOMER_CASH)
    );
    assert(receiptCashRes.status === 200, 'Cash shopper receipt generated');

    const paidReceipt = receiptCashRes.body.data;
    assert(paidReceipt.tax === 97.63 && paidReceipt.subtotal === 922.37 && paidReceipt.total_amount === 1020,
      'Receipt retains frozen mixed-basket tax and amount charged');
    assert(paidReceipt.items.some(item => item.tax_rate === 0.18) && paidReceipt.items.some(item => item.tax_rate === 0),
      'Receipt retains both line rates');
    const guardVerifyCash = await makeRequest(
      'POST',
      '/gate/verify-receipt',
      {
        raw_qr_payload: receiptCashRes.body.data.raw_qr_payload,
      },
      authHeaders(GUARD)
    );
    assert(guardVerifyCash.status === 200, 'Cash receipt verified at gate');
    assert(guardVerifyCash.body.data.isValid === true, 'Cash receipt isValid: true');

    const clearExitCash = await makeRequest(
      'POST',
      '/gate/clear-exit',
      {
        session_id: cashSessionId,
      },
      authHeaders(GUARD)
    );
    assert(clearExitCash.status === 200, 'Cash customer exit cleared');
    assert(clearExitCash.body.data.status === SESSION_STATUS.EXIT_CLEARED, 'Cash session finalized to EXIT_CLEARED');

    // -------------------------------------------------------------------------
    // STAGE 4: STORE MANAGER ANALYTICS & AUDIT RECONCILIATION
    // -------------------------------------------------------------------------
    console.log('\n--- [STAGE 4: Store Manager Analytics & Audit Trail Verification] ---');

    // 4.1 Floor Metrics API
    const metricsRes = await makeRequest(
      'GET',
      '/manager/metrics',
      null,
      authHeaders(MANAGER)
    );
    assert(metricsRes.status === 200, 'Store manager floor metrics retrieved successfully (200)');
    const metrics = metricsRes.body.data;
    assert(metrics.kpis.total_revenue_today >= (1340 + 1020), `Total revenue correctly tracked: PKR ${metrics.kpis.total_revenue_today}`);
    assert(metrics.kpis.completed_today >= 2, `Completed sessions tracked in floor metrics: ${metrics.kpis.completed_today}`);

    // 4.2 Centralized Audit Logs Query
    const auditRes = await makeRequest(
      'GET',
      '/manager/audit-logs?limit=50',
      null,
      authHeaders(MANAGER)
    );
    assert(auditRes.status === 200, 'Manager retrieved centralized audit logs (200)');
    const auditLogs = auditRes.body.data.logs;
    assert(auditLogs.length > 0, `Audit logs captured: ${auditLogs.length} events logged`);

    // Verify presence of critical audit event types
    const eventTypes = auditLogs.map((l) => l.event_type || l.action);
    const actions = auditLogs.map((l) => l.action || l.event_type);
    assert(eventTypes.includes('EXIT_EVENT') || actions.includes('GATE_EXIT_CLEARED'), 'Audit log contains EXIT_EVENT / GATE_EXIT_CLEARED');
    assert(eventTypes.includes('SECURITY_ALERT') || actions.includes('EXIT_REPLAY_ATTEMPT_BLOCKED') || actions.includes('REPLAY_EXIT_ATTEMPT'), 'Audit log contains SECURITY_ALERT from replay attempt');

    // 4.3 Security Alerts Verification
    const alertsRes = await makeRequest(
      'GET',
      '/manager/security-alerts',
      null,
      authHeaders(MANAGER)
    );
    assert(alertsRes.status === 200, 'Manager retrieved security anomaly alerts (200)');
    const replayAlert = alertsRes.body.data.alerts.find(
      (a) => (a.anomaly_type === 'REPLAY_EXIT_ATTEMPT' || a.type === 'REPLAY_EXIT_ATTEMPT') && a.session_id === digitalSessionId
    );
    assert(Boolean(replayAlert), 'Replay exit attack registered in /security_alerts for digital session');
    assert(replayAlert.severity === 'CRITICAL', 'Replay anomaly alert assigned CRITICAL severity');

    console.log('\n================================================================');
    console.log(`🎉 ALL ${passedTests} END-TO-END INTEGRATION ASSERTIONS PASSED!`);
    console.log('================================================================\n');
  } finally {
    server.close();
  }
}

if (require.main === module) {
  runE2ETests().catch((err) => {
    console.error('\n❌ E2E Integration Test Suite Failed:', err);
    process.exit(1);
  });
}

module.exports = runE2ETests;
