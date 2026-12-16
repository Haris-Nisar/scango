const http = require('http');
const app = require('../src/app');
const { db, auth } = require('../src/config/firebase');
const { SESSION_STATUS } = require('../src/constants/sessionStatus');
const managerService = require('../src/services/manager.service');

/**
 * Automated Integration Test Suite for SG-045:
 * Store Manager Real-Time Analytics Backend Service (EPIC-15)
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 13 & 20
 */
async function runTests() {
  console.log('\n================================================================');
  console.log('🚀 RUNNING SG-045 STORE MANAGER REAL-TIME METRICS BACKEND TESTS');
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

    console.log('\n--- SECTION 0: Staff roster has no placeholder staff ---');
    const emptyMetrics = await managerService.getMetrics({ storeId: 'STORE-EMPTY' });
    assert(Array.isArray(emptyMetrics.staff_roster) && emptyMetrics.staff_roster.length === 0,
      'Empty users collection returns an empty staff roster (no fake staff)');

    // 1. Create Staff & Customer Accounts
    const managerUser = await auth.createUser({ email: `mgr_${timestamp}@scango.pk` });
    await auth.setCustomUserClaims(managerUser.uid, { role: 'STORE_MANAGER' });
    const managerToken = managerUser.uid;

    const cashierUser = await auth.createUser({ email: `cashier_${timestamp}@scango.pk` });
    await auth.setCustomUserClaims(cashierUser.uid, { role: 'CASHIER' });
    const cashierToken = cashierUser.uid;

    const guardUser = await auth.createUser({ email: `guard_${timestamp}@scango.pk` });
    await auth.setCustomUserClaims(guardUser.uid, { role: 'GATE_GUARD' });
    const guardToken = guardUser.uid;

    const custUser = await auth.createUser({ email: `cust_${timestamp}@scango.pk` });
    await auth.setCustomUserClaims(custUser.uid, { role: 'CUSTOMER' });
    const customerToken = custUser.uid;

    // Seed manager in users collection
    await db.collection('users').doc(managerUser.uid).set({
      uid: managerUser.uid,
      name: 'Zahid Khan (Store Manager)',
      email: managerUser.email,
      role: 'STORE_MANAGER',
      is_active: true,
      created_at: new Date().toISOString(),
    });

    await db.collection('users').doc(cashierUser.uid).set({
      uid: cashierUser.uid,
      full_name: 'Ali Raza (Cashier)',
      email: cashierUser.email,
      role: 'CASHIER',
      is_active: true,
      created_at: new Date().toISOString(),
    });

    console.log('\n--- SECTION 1: Manager Route RBAC Security ---');
    // Test 1: Unauthenticated request rejected
    const unauthRes = await makeRequest('GET', '/manager/metrics');
    assert(unauthRes.status === 401, 'Rejects unauthenticated request with 401');

    // Test 2: Customer role rejected
    const custRes = await makeRequest(
      'GET',
      '/manager/metrics',
      null,
      { Authorization: `Bearer ${customerToken}` }
    );
    assert(custRes.status === 403, 'Rejects CUSTOMER role with 403');

    // Test 3: Cashier role rejected
    const cashierRes = await makeRequest(
      'GET',
      '/manager/metrics',
      null,
      { Authorization: `Bearer ${cashierToken}` }
    );
    assert(cashierRes.status === 403, 'Rejects CASHIER role with 403');

    // Test 4: Gate Guard role rejected
    const guardRes = await makeRequest(
      'GET',
      '/manager/metrics',
      null,
      { Authorization: `Bearer ${guardToken}` }
    );
    assert(guardRes.status === 403, 'Rejects GATE_GUARD role with 403');

    // Test 5: Store Manager authorized
    const authRes = await makeRequest(
      'GET',
      '/manager/metrics',
      null,
      { Authorization: `Bearer ${managerToken}` }
    );
    assert(authRes.status === 200, 'STORE_MANAGER authorized with 200 OK');
    assert(authRes.body.success === true, 'Returns success: true');

    console.log('\n--- SECTION 2: Real-Time Floor Metrics Aggregation ---');
    const nowIso = new Date().toISOString();
    const storeId = 'STORE-ISB-01';

    // Seed 2 active shopping sessions
    await db.collection('shopping_sessions').doc(`SE-ACT-1-${timestamp}`).set({
      session_id: `SE-ACT-1-${timestamp}`,
      store_id: storeId,
      status: SESSION_STATUS.ACTIVE,
      customer_name: 'Shopper One',
      items: [{ product_id: 'p1', quantity: 2, total_price: 1000 }],
      total_amount: 1000,
      created_at: nowIso,
    });

    await db.collection('shopping_sessions').doc(`SE-ACT-2-${timestamp}`).set({
      session_id: `SE-ACT-2-${timestamp}`,
      store_id: storeId,
      status: SESSION_STATUS.PENDING_PAYMENT,
      customer_name: 'Shopper Two',
      items: [{ product_id: 'p2', quantity: 1, total_price: 500 }],
      total_amount: 500,
      created_at: nowIso,
    });

    // Seed 2 completed sessions: 1 JazzCash (2530), 1 Cash (1420) settled by cashier
    await db.collection('shopping_sessions').doc(`SE-CMP-1-${timestamp}`).set({
      session_id: `SE-CMP-1-${timestamp}`,
      store_id: storeId,
      status: SESSION_STATUS.PAID,
      payment_status: 'PAID',
      payment_method: 'JAZZCASH',
      customer_name: 'Shopper Three',
      items: [{ product_id: 'p3', quantity: 3, total_price: 2530 }],
      total_amount: 2530.00,
      amount_settled: 2530.00,
      created_at: nowIso,
      updated_at: nowIso,
    });

    await db.collection('shopping_sessions').doc(`SE-CMP-2-${timestamp}`).set({
      session_id: `SE-CMP-2-${timestamp}`,
      store_id: storeId,
      status: SESSION_STATUS.EXIT_CLEARED,
      payment_status: 'PAID',
      payment_method: 'CASH',
      cashier_uid: cashierUser.uid,
      cash_received: 1500.00,
      customer_name: 'Shopper Four',
      items: [{ product_id: 'p4', quantity: 2, total_price: 1420 }],
      total_amount: 1420.00,
      amount_settled: 1420.00,
      created_at: nowIso,
      cleared_at: nowIso,
    });

    // Seed a security alert audit log
    await db.collection('audit_logs').add({
      log_id: `alert_${timestamp}`,
      action: 'EXIT_ATTEMPT_UNPAID_CART',
      event_type: 'SECURITY_ALERT',
      session_id: `SE-UNP-${timestamp}`,
      details: { total_payable: 3890.00 },
      timestamp: nowIso,
    });

    // These fixtures write directly to the database after warming the overview.
    // Expire the cached summary before testing the newly seeded aggregates.
    require('../src/utils/readCache').invalidate('analytics');
    // Fetch updated metrics
    const metricsRes = await makeRequest(
      'GET',
      `/manager/metrics?store_id=${storeId}`,
      null,
      { Authorization: `Bearer ${managerToken}` }
    );

    assert(metricsRes.status === 200, 'Metrics query returns 200 OK');
    const data = metricsRes.body.data;

    // Test 6: Verify KPIs
    assert(data.store_id === storeId, 'Returns matched store_id');
    assert(data.kpis.active_shoppers >= 2, 'Counts active shoppers on floor');
    assert(data.kpis.completed_today >= 2, 'Counts completed sessions today');
    assert(data.kpis.total_revenue_today >= 3950.00, 'Aggregates settled revenue (2530 + 1420 = 3950)');
    assert(data.kpis.fraud_alerts_count >= 1, 'Records security alert incidents');

    // Test 7: Verify Payment Distribution
    assert(data.payment_distribution.jazzcash.count >= 1, 'Records JazzCash transaction count');
    assert(data.payment_distribution.jazzcash.amount >= 2530, 'Records JazzCash settled amount');
    assert(data.payment_distribution.cash.count >= 1, 'Records Cash transaction count');
    assert(data.payment_distribution.cash.amount >= 1420, 'Records Cash settled amount');

    // Test 8: Verify Hourly Sales Curve
    assert(Array.isArray(data.hourly_revenue_curve), 'Returns hourly revenue curve array');
    assert(data.hourly_revenue_curve.length > 0, 'Hourly curve contains time buckets');

    // Test 9: Verify Cashier Performance
    assert(Array.isArray(data.cashier_performance), 'Returns cashier performance array');
    const cashierRecord = data.cashier_performance.find((c) => c.cashier_uid === cashierUser.uid);
    assert(cashierRecord !== undefined, 'Tracks specific cashier transactions');
    if (cashierRecord) {
      assert(cashierRecord.transactions_count >= 1, 'Cashier processed at least 1 cash transaction');
      assert(cashierRecord.cash_collected >= 1420, 'Cashier collected cash amount recorded');
    }

    // Test 10: Verify Staff Roster & Recent Alerts
    assert(Array.isArray(data.staff_roster), 'Returns staff roster array');
    assert(data.staff_roster.length >= 2, 'Staff roster contains active store staff');
    const cashierStaff = data.staff_roster.find((s) => s.uid === cashierUser.uid);
    assert(cashierStaff && cashierStaff.name === 'Ali Raza (Cashier)', 'Staff roster reads full_name when name is absent');
    const managerStaff = data.staff_roster.find((s) => s.uid === managerUser.uid);
    assert(managerStaff && managerStaff.name === 'Zahid Khan (Store Manager)', 'Staff roster falls back to name');
    assert(!data.staff_roster.some((s) => ['mgr_01', 'csh_01', 'grd_01'].includes(s.uid)), 'No placeholder staff in roster');
    assert(Array.isArray(data.recent_security_alerts), 'Returns recent security alerts list');
    assert(data.recent_security_alerts.length >= 1, 'Contains logged security alerts');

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
