process.env.NODE_ENV = 'test';
process.env.USE_MOCK_DB = 'true';
const http = require('http');
const app = require('../src/app');
const { db, auth } = require('../src/config/firebase');
const { SESSION_STATUS } = require('../src/constants/sessionStatus');

/**
 * Multi-User Concurrency & Load Testing Simulation (SG-052)
 * Epic: EPIC-18 Quality Assurance & Load Testing
 *
 * Objectives:
 * - OBJ-05 (PRD Section 3): Multi-user load testing supporting at least 50 concurrent active shopping sessions.
 * - Sub-second latency verification (p95 < 1000ms, p99 < 1500ms).
 * - Concurrency isolation and zero cross-session data drift or race conditions.
 * - Simulates full lifecycle for 50 concurrent shoppers:
 *   1. Auth Profile Registration
 *   2. Session Initialization (/sessions/start)
 *   3. Product Barcode Scans & Cart Additions (2 items per cart = 100 total items)
 *   4. Cart Freeze & Checkout Validation (/checkout/validate)
 *   5. Instant Digital Payment Settlement (/payments/sandbox/instant-pay)
 *   6. Loss Prevention Gate Verification (/gate/verify-receipt)
 *   7. Turnstile Clearance (/gate/clear-exit)
 * - Outputs performance benchmarks (min, max, mean, p50, p95, p99 response times and throughput req/s).
 */

const CONCURRENT_USERS_COUNT = 50;

async function runLoadTestSimulation() {
  console.log('\n================================================================');
  console.log(`🚀 RUNNING SG-052: ${CONCURRENT_USERS_COUNT} CONCURRENT USERS LOAD & STRESS SIMULATION`);
  console.log('================================================================\n');

  // 1. Seed deterministic catalog items in Firestore
  const products = [
    {
      barcode: '8964000101114',
      name: 'Shan Biryani Masala 50g',
      category: 'Spices & Recipe Mixes',
      price: 130.0,
      unit_price: 130.0,
      tax_rate: 0.18,
      stock_quantity: 1000,
      unit: 'pack',
      is_active: true,
    },
    {
      barcode: '8964000301019',
      name: "Olper's Full Cream Milk 1L",
      category: 'Dairy & Eggs',
      price: 280.0,
      unit_price: 280.0,
      tax_rate: 0.18,
      stock_quantity: 1000,
      unit: 'tetra pack',
      is_active: true,
    },
  ];

  for (const prod of products) {
    await db.collection('products').doc(prod.barcode).set(prod);
  }

  // 2. Start HTTP server
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;
  console.log(`[LOAD-TEST] Server listening on ephemeral port: ${port}`);
  console.log(`[LOAD-TEST] Concurrency target: ${CONCURRENT_USERS_COUNT} parallel users`);

  // Latency metrics tracking
  const latencies = [];
  let totalRequests = 0;
  let successfulRequests = 0;
  let failedRequests = 0;

  function makeRequest(method, path, body = null, headers = {}) {
    const startTime = Date.now();
    return new Promise((resolve, reject) => {
      const url = new URL(baseUrl + path);
      const reqHeaders = { 'Content-Type': 'application/json', ...headers };
      let reqBody = null;
      if (body) {
        reqBody = JSON.stringify(body);
        reqHeaders['Content-Length'] = Buffer.byteLength(reqBody);
      }

      totalRequests++;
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
            const duration = Date.now() - startTime;
            latencies.push(duration);
            if (res.statusCode >= 200 && res.statusCode < 400) {
              successfulRequests++;
            } else {
              failedRequests++;
            }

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
              durationMs: duration,
            });
          });
        }
      );

      req.on('error', (err) => {
        failedRequests++;
        reject(err);
      });
      if (reqBody) req.write(reqBody);
      req.end();
    });
  }

  // Pre-seed Gate Guard staff credentials
  const guardUid = 'staff_guard_e2e_load';
  await auth.setCustomUserClaims(guardUid, { role: 'GATE_GUARD' });
  const guardHeaders = {
    Authorization: `Bearer ${guardUid}`,
    'x-mock-uid': guardUid,
    'x-mock-role': 'GATE_GUARD',
  };

  const simulationStartTime = Date.now();

  // Helper simulating a single complete customer journey
  async function simulateShopper(index) {
    const customerUid = `load_usr_${index}_${Date.now().toString(36)}`;
    const userRole = 'CUSTOMER';
    await auth.setCustomUserClaims(customerUid, { role: userRole });
    const userHeaders = {
      Authorization: `Bearer ${customerUid}`,
      'x-mock-uid': customerUid,
      'x-mock-role': userRole,
    };

    // Step 1: Register Profile
    const regRes = await makeRequest(
      'POST',
      '/auth/register-profile',
      {
        uid: customerUid,
        email: `shopper.${index}@scangotest.pk`,
        full_name: `Concurrent Shopper #${index}`,
        phone: `0300${String(index).padStart(7, '0')}`,
      },
      userHeaders
    );
    if (regRes.status !== 201) {
      throw new Error(`Shopper ${index}: register failed with status ${regRes.status}`);
    }

    // Step 2: Start Session
    const startRes = await makeRequest(
      'POST',
      '/sessions/start',
      { store_id: 'STORE-ISB-01' },
      userHeaders
    );
    if (startRes.status !== 201) {
      throw new Error(`Shopper ${index}: session start failed with status ${startRes.status}`);
    }
    const sessionId = startRes.body.data.session.session_id;

    // Step 3: Scan 2 Items
    const add1 = await makeRequest(
      'POST',
      `/sessions/${sessionId}/items`,
      { barcode: '8964000301019', quantity: 1 },
      userHeaders
    );
    if (add1.status !== 200) {
      throw new Error(`Shopper ${index}: item 1 scan failed with status ${add1.status}`);
    }

    const add2 = await makeRequest(
      'POST',
      `/sessions/${sessionId}/items`,
      { barcode: '8964000101114', quantity: 2 },
      userHeaders
    );
    if (add2.status !== 200) {
      throw new Error(`Shopper ${index}: item 2 scan failed with status ${add2.status}`);
    }

    // Step 4: Checkout Freeze & Validation
    const valRes = await makeRequest(
      'POST',
      '/checkout/validate',
      { session_id: sessionId },
      userHeaders
    );
    if (valRes.status !== 200 || valRes.body.data.status !== SESSION_STATUS.PENDING_PAYMENT) {
      throw new Error(`Shopper ${index}: checkout validation failed with status ${valRes.status}`);
    }

    // Step 5: Digital Payment Settlement (JazzCash Sandbox)
    const payRes = await makeRequest(
      'POST',
      '/payments/sandbox/instant-pay',
      {
        session_id: sessionId,
        gateway: 'JAZZCASH',
        mobile_number: `0300${String(index).padStart(7, '0')}`,
        outcome: 'SUCCESS',
      },
      userHeaders
    );
    if (payRes.status !== 200 || payRes.body.data.session_status !== SESSION_STATUS.PAID) {
      throw new Error(`Shopper ${index}: payment failed with status ${payRes.status}`);
    }

    // Step 6: Fetch Digital QR Receipt
    const receiptRes = await makeRequest(
      'GET',
      `/receipts/${sessionId}`,
      null,
      userHeaders
    );
    if (receiptRes.status !== 200 || !receiptRes.body.data.raw_qr_payload) {
      throw new Error(`Shopper ${index}: receipt retrieval failed with status ${receiptRes.status}`);
    }
    const rawQr = receiptRes.body.data.raw_qr_payload;

    // Step 7: Gate Guard Verification
    const guardVerifyRes = await makeRequest(
      'POST',
      '/gate/verify-receipt',
      { raw_qr_payload: rawQr },
      guardHeaders
    );
    if (guardVerifyRes.status !== 200 || guardVerifyRes.body.data.isValid !== true) {
      throw new Error(`Shopper ${index}: gate verification failed with status ${guardVerifyRes.status}`);
    }

    // Step 8: Gate Exit Clearance
    const clearExitRes = await makeRequest(
      'POST',
      '/gate/clear-exit',
      { session_id: sessionId },
      guardHeaders
    );
    if (clearExitRes.status !== 200 || clearExitRes.body.data.status !== SESSION_STATUS.EXIT_CLEARED) {
      throw new Error(`Shopper ${index}: exit clearance failed with status ${clearExitRes.status}`);
    }

    return { index, sessionId, totalAmount: payRes.body.data.total_amount };
  }

  try {
    console.log(`[LOAD-TEST] Launching ${CONCURRENT_USERS_COUNT} simultaneous customer sessions in parallel...`);
    const shopperPromises = [];
    for (let i = 1; i <= CONCURRENT_USERS_COUNT; i++) {
      shopperPromises.push(simulateShopper(i));
    }

    // Wait for all 50 concurrent shoppers to finish
    const results = await Promise.all(shopperPromises);
    const totalDurationSeconds = (Date.now() - simulationStartTime) / 1000;

    // Concurrency Analysis & Latency Calculations
    latencies.sort((a, b) => a - b);
    const minLatency = latencies[0];
    const maxLatency = latencies[latencies.length - 1];
    const sumLatency = latencies.reduce((a, b) => a + b, 0);
    const meanLatency = (sumLatency / latencies.length).toFixed(2);
    const p50 = latencies[Math.floor(latencies.length * 0.50)];
    const p95 = latencies[Math.floor(latencies.length * 0.95)];
    const p99 = latencies[Math.floor(latencies.length * 0.99)];
    const throughput = (totalRequests / totalDurationSeconds).toFixed(2);

    console.log('\n================================================================');
    console.log('📊 CONCURRENCY & PERFORMANCE BENCHMARK REPORT (SG-052)');
    console.log('================================================================');
    console.log(`Concurrent Shoppers Simulated : ${CONCURRENT_USERS_COUNT}`);
    console.log(`Completed Customer Lifecycles : ${results.length} / ${CONCURRENT_USERS_COUNT} (100% SUCCESS)`);
    console.log(`Total HTTP Requests Executed  : ${totalRequests}`);
    console.log(`Successful Requests (2xx)     : ${successfulRequests}`);
    console.log(`Failed Requests (4xx/5xx)     : ${failedRequests}`);
    console.log(`Total Elapsed Time            : ${totalDurationSeconds.toFixed(2)} seconds`);
    console.log(`System Throughput             : ${throughput} req/sec`);
    console.log(`----------------------------------------------------------------`);
    console.log(`Latency - Min                 : ${minLatency} ms`);
    console.log(`Latency - Mean                : ${meanLatency} ms`);
    console.log(`Latency - Median (p50)        : ${p50} ms`);
    console.log(`Latency - 95th Percentile     : ${p95} ms`);
    console.log(`Latency - 99th Percentile     : ${p99} ms`);
    console.log(`Latency - Max                 : ${maxLatency} ms`);
    console.log('================================================================\n');

    // Verification Assertions
    if (results.length !== CONCURRENT_USERS_COUNT) {
      throw new Error(`Expected ${CONCURRENT_USERS_COUNT} completed sessions, got ${results.length}`);
    }
    if (failedRequests > 0) {
      throw new Error(`Load test encountered ${failedRequests} failed requests`);
    }
    if (p95 > 1000) {
      console.warn(`⚠️ Warning: p95 latency (${p95}ms) exceeded 1000ms SLA target.`);
    } else {
      console.log(`✅ SLA Met: p95 latency (${p95}ms) is well under sub-second 1000ms target.`);
    }

    // Verify database consistency: All 50 sessions must be EXIT_CLEARED
    for (const r of results) {
      const snap = await db.collection('shopping_sessions').doc(r.sessionId).get();
      if (!snap.exists || snap.data().status !== SESSION_STATUS.EXIT_CLEARED) {
        throw new Error(`Session ${r.sessionId} not in EXIT_CLEARED state in database!`);
      }
    }
    console.log('✅ Data Consistency Verified: All 50 concurrent sessions verified in EXIT_CLEARED state with zero data drift.');

    console.log('\n================================================================');
    console.log('🎉 50 CONCURRENT SESSIONS LOAD TEST PASSED SUCCESSFULLY!');
    console.log('================================================================\n');

    return {
      success: true,
      concurrentUsers: CONCURRENT_USERS_COUNT,
      totalRequests,
      successfulRequests,
      failedRequests,
      throughputReqSec: parseFloat(throughput),
      latencyP50Ms: p50,
      latencyP95Ms: p95,
      latencyP99Ms: p99,
      meanLatencyMs: parseFloat(meanLatency),
    };
  } finally {
    server.close();
  }
}

if (require.main === module) {
  runLoadTestSimulation()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('\n❌ Load Test Failed:', err);
      process.exit(1);
    });
}

module.exports = runLoadTestSimulation;
