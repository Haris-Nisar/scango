/**
 * Session Lifecycle & Inactivity Sweeper Integration Test Suite (SG-019)
 * Tests POST /api/v1/sessions/:id/cancel, cancellation state machine guards,
 * security anomaly alerts for high-value cart cancellations, and the 90-minute inactivity sweeper.
 * Reference: docs/PRD.md Section 7 & Section 27.2, docs/SECURITY_AND_ACCESS.md Section 11
 */

const http = require('http');
const app = require('../src/app');
const { auth, db } = require('../src/config/firebase');
const sessionService = require('../src/services/session.service');
const { SESSION_STATUS } = require('../src/constants/sessionStatus');

async function runSessionLifecycleTests() {
  console.log('\n================================================================');
  console.log('Starting Session Lifecycle & Sweeper Test Suite (SG-019)...');
  console.log('================================================================\n');

  // Setup roles & tokens
  await auth.setCustomUserClaims('cust_ali_301', { role: 'CUSTOMER' });
  await auth.setCustomUserClaims('cust_fatima_302', { role: 'CUSTOMER' });
  await auth.setCustomUserClaims('staff_mgr_lifecycle', { role: 'STORE_MANAGER' });
  await auth.setCustomUserClaims('staff_cashier_lifecycle', { role: 'CASHIER' });

  const tokenAli = 'Bearer cust_ali_301';
  const tokenFatima = 'Bearer cust_fatima_302';
  const tokenManager = 'Bearer staff_mgr_lifecycle';
  const tokenCashier = 'Bearer staff_cashier_lifecycle';

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  console.log(`[TEST] Test server listening on ephemeral port: ${port}`);

  function makeRequest({ path, method = 'GET', authHeader = null, body = null }) {
    return new Promise((resolve, reject) => {
      const headers = { 'Content-Type': 'application/json' };
      if (authHeader) headers['Authorization'] = authHeader;

      const options = {
        hostname: '127.0.0.1',
        port: port,
        path: path,
        method: method,
        headers: headers,
      };

      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          try {
            resolve({ statusCode: res.statusCode, body: JSON.parse(data) });
          } catch (e) {
            resolve({ statusCode: res.statusCode, body: data });
          }
        });
      });

      req.on('error', (err) => reject(err));
      if (body) req.write(JSON.stringify(body));
      req.end();
    });
  }

  try {
    // -------------------------------------------------------------
    // Test 1: Unauthenticated cancellation attempt
    // -------------------------------------------------------------
    console.log('[TEST] Test 1: POST /api/v1/sessions/SE-111111-AU/cancel without auth token');
    const res1 = await makeRequest({
      path: '/api/v1/sessions/SE-111111-AU/cancel',
      method: 'POST',
      body: { reason: 'Changed mind' },
    });
    if (res1.statusCode !== 401) {
      throw new Error(`Expected 401 for unauthenticated cancel, got: ${res1.statusCode}`);
    }
    console.log('✅ Test 1 PASSED: Unauthenticated session cancellation rejected with 401.');

    // -------------------------------------------------------------
    // Test 2: Customer creates a session and cancels it cleanly
    // -------------------------------------------------------------
    console.log('[TEST] Test 2: Customer Ali creates a session and cancels it cleanly');
    const startRes = await makeRequest({
      path: '/api/v1/sessions/start',
      method: 'POST',
      authHeader: tokenAli,
    });
    if (startRes.statusCode !== 201) {
      throw new Error(`Failed to create initial session: ${JSON.stringify(startRes.body)}`);
    }
    const sessionAli = startRes.body.data.session;
    const aliSessionId = sessionAli.session_id;

    const cancelRes = await makeRequest({
      path: `/api/v1/sessions/${aliSessionId}/cancel`,
      method: 'POST',
      authHeader: tokenAli,
      body: { reason: 'Left store before shopping' },
    });
    if (cancelRes.statusCode !== 200) {
      throw new Error(`Expected 200 on cancel, got: ${cancelRes.statusCode} - ${JSON.stringify(cancelRes.body)}`);
    }
    const cancelledSession = cancelRes.body.data.session;
    if (cancelledSession.status !== SESSION_STATUS.CANCELLED) {
      throw new Error(`Expected status CANCELLED, got: ${cancelledSession.status}`);
    }
    if (!cancelledSession.cancelled_at || cancelledSession.cancelled_by !== 'cust_ali_301') {
      throw new Error('Missing or incorrect cancelled_at / cancelled_by metadata.');
    }
    if (cancelledSession.cancel_reason !== 'Left store before shopping') {
      throw new Error(`Unexpected cancel reason: ${cancelledSession.cancel_reason}`);
    }
    console.log(`✅ Test 2 PASSED: Session [${aliSessionId}] successfully marked CANCELLED with audit metadata.`);

    // -------------------------------------------------------------
    // Test 3: Idempotency / Already Cancelled rejection
    // -------------------------------------------------------------
    console.log('[TEST] Test 3: Attempting to cancel an already cancelled session');
    const reCancelRes = await makeRequest({
      path: `/api/v1/sessions/${aliSessionId}/cancel`,
      method: 'POST',
      authHeader: tokenAli,
    });
    const reCancelCode = reCancelRes.body.error ? reCancelRes.body.error.code : reCancelRes.body.code;
    if (reCancelRes.statusCode !== 400 || reCancelCode !== 'SESSION_ALREADY_CANCELLED') {
      throw new Error(`Expected 400 SESSION_ALREADY_CANCELLED, got: ${reCancelRes.statusCode} ${JSON.stringify(reCancelRes.body)}`);
    }
    console.log('✅ Test 3 PASSED: 400 SESSION_ALREADY_CANCELLED strictly enforced on repeat cancellation.');

    // -------------------------------------------------------------
    // Test 4: Starting a new session after cancellation succeeds
    // -------------------------------------------------------------
    console.log('[TEST] Test 4: Verifying customer can start a new session after previous one cancelled');
    const newStartRes = await makeRequest({
      path: '/api/v1/sessions/start',
      method: 'POST',
      authHeader: tokenAli,
    });
    if (newStartRes.statusCode !== 201) {
      throw new Error(`Expected 201 for fresh session after cancellation, got: ${newStartRes.statusCode}`);
    }
    const aliSecondSessionId = newStartRes.body.data.session.session_id;
    console.log(`✅ Test 4 PASSED: Exclusivity lock released; customer started new session [${aliSecondSessionId}].`);

    // -------------------------------------------------------------
    // Test 5: Customer Fatima cannot cancel Ali's session (isolation)
    // -------------------------------------------------------------
    console.log('[TEST] Test 5: Customer Fatima attempts to cancel Ali\'s session');
    const foreignCancelRes = await makeRequest({
      path: `/api/v1/sessions/${aliSecondSessionId}/cancel`,
      method: 'POST',
      authHeader: tokenFatima,
    });
    if (foreignCancelRes.statusCode !== 403) {
      throw new Error(`Expected 403 FORBIDDEN on cross-customer cancel, got: ${foreignCancelRes.statusCode}`);
    }
    console.log('✅ Test 5 PASSED: 403 FORBIDDEN strictly enforced on cross-customer cancellation.');

    // -------------------------------------------------------------
    // Test 6: Rejection of cancellation for PAID or EXIT_CLEARED sessions
    // -------------------------------------------------------------
    console.log('[TEST] Test 6: Attempting to cancel PAID and EXIT_CLEARED sessions');
    const paidSessionId = 'SE-888888-AU';
    await db.collection('shopping_sessions').doc(paidSessionId).set({
      session_id: paidSessionId,
      customer_uid: 'cust_ali_301',
      status: SESSION_STATUS.PAID,
      total_amount: 1200.0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    const cancelPaidRes = await makeRequest({
      path: `/api/v1/sessions/${paidSessionId}/cancel`,
      method: 'POST',
      authHeader: tokenAli,
    });
    const paidCode = cancelPaidRes.body.error ? cancelPaidRes.body.error.code : cancelPaidRes.body.code;
    if (cancelPaidRes.statusCode !== 400 || paidCode !== 'SESSION_CANNOT_BE_CANCELLED') {
      throw new Error(`Expected 400 SESSION_CANNOT_BE_CANCELLED for paid session, got: ${cancelPaidRes.statusCode} ${JSON.stringify(cancelPaidRes.body)}`);
    }
    console.log('✅ Test 6 PASSED: 400 SESSION_CANNOT_BE_CANCELLED rejected cancellation of PAID session.');

    // -------------------------------------------------------------
    // Test 7: Security Anomaly: HIGH_VALUE_CART_CANCEL (> Rs. 10,000)
    // -------------------------------------------------------------
    console.log('[TEST] Test 7: Cancelling high-value cart (> PKR 10,000) triggers audit alert');
    const highValSessionId = 'SE-777777-AU';
    await db.collection('shopping_sessions').doc(highValSessionId).set({
      session_id: highValSessionId,
      customer_uid: 'cust_ali_301',
      status: SESSION_STATUS.ACTIVE,
      total_amount: 14500.0, // Exceeds Rs. 10,000
      items: [
        { barcode: '8964001001017', name: 'Dalda Oil 5L', price: 2700, quantity: 5 },
      ],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    const highValCancelRes = await makeRequest({
      path: `/api/v1/sessions/${highValSessionId}/cancel`,
      method: 'POST',
      authHeader: tokenAli,
      body: { reason: 'Items too expensive' },
    });
    if (highValCancelRes.statusCode !== 200) {
      throw new Error(`Expected 200 on high-value cancel, got: ${highValCancelRes.statusCode}`);
    }

    // Verify audit log has HIGH_VALUE_CART_CANCEL entry
    const auditSnapshot = await db.collection('audit_logs').where('event_type', '==', 'HIGH_VALUE_CART_CANCEL').get();
    if (auditSnapshot.empty) {
      throw new Error('Expected HIGH_VALUE_CART_CANCEL record in audit_logs collection.');
    }
    const auditRecord = auditSnapshot.docs[0].data();
    if (auditRecord.session_id !== highValSessionId || auditRecord.severity !== 'HIGH') {
      throw new Error(`Invalid audit record data: ${JSON.stringify(auditRecord)}`);
    }
    console.log('✅ Test 7 PASSED: HIGH_VALUE_CART_CANCEL security anomaly alert logged in audit_logs.');

    // -------------------------------------------------------------
    // Test 8: Store Manager override cancellation
    // -------------------------------------------------------------
    console.log('[TEST] Test 8: Store Manager override cancels a stuck session');
    const managerCancelRes = await makeRequest({
      path: `/api/v1/sessions/${aliSecondSessionId}/cancel`,
      method: 'POST',
      authHeader: tokenManager,
      body: { reason: 'Customer walked away from cart' },
    });
    if (managerCancelRes.statusCode !== 200) {
      throw new Error(`Expected 200 on manager cancel, got: ${managerCancelRes.statusCode}`);
    }
    console.log('✅ Test 8 PASSED: Store Manager successfully cancelled session with administrative reason.');

    // -------------------------------------------------------------
    // Test 9: Inactivity Sweeper marks sessions idle > 90 min as ABANDONED
    // -------------------------------------------------------------
    console.log('[TEST] Test 9: Sweeper engine detects sessions idle > 90 minutes (BR-07)');
    const oldSessionId = 'SE-OLD901-AU';
    const recentSessionId = 'SE-NEW101-AU';
    const ninetyFiveMinutesAgo = new Date(Date.now() - 95 * 60 * 1000).toISOString();
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();

    // Old inactive session
    await db.collection('shopping_sessions').doc(oldSessionId).set({
      session_id: oldSessionId,
      customer_uid: 'cust_idle_user_99',
      status: SESSION_STATUS.ACTIVE,
      created_at: ninetyFiveMinutesAgo,
      start_time: ninetyFiveMinutesAgo,
      updated_at: ninetyFiveMinutesAgo,
    });

    // Recent active session
    await db.collection('shopping_sessions').doc(recentSessionId).set({
      session_id: recentSessionId,
      customer_uid: 'cust_recent_user_11',
      status: SESSION_STATUS.ACTIVE,
      created_at: tenMinutesAgo,
      start_time: tenMinutesAgo,
      updated_at: tenMinutesAgo,
    });

    // Non-manager cannot call sweep endpoint
    const unauthSweepRes = await makeRequest({
      path: '/api/v1/sessions/sweep-abandoned',
      method: 'POST',
      authHeader: tokenAli,
    });
    if (unauthSweepRes.statusCode !== 403) {
      throw new Error(`Expected 403 FORBIDDEN for non-manager sweep, got: ${unauthSweepRes.statusCode}`);
    }

    // Manager executes sweep
    const sweepRes = await makeRequest({
      path: '/api/v1/sessions/sweep-abandoned',
      method: 'POST',
      authHeader: tokenManager,
      body: { threshold_minutes: 90 },
    });
    if (sweepRes.statusCode !== 200) {
      throw new Error(`Expected 200 for sweep, got: ${sweepRes.statusCode} - ${JSON.stringify(sweepRes.body)}`);
    }

    const sweepData = sweepRes.body.data;
    if (sweepData.swept_count < 1) {
      throw new Error(`Expected at least 1 swept session, got: ${sweepData.swept_count}`);
    }

    // Verify old session document is now ABANDONED
    const sweptOldDoc = await sessionService.getSessionById(oldSessionId);
    if (sweptOldDoc.status !== SESSION_STATUS.ABANDONED) {
      throw new Error(`Expected status ABANDONED for ${oldSessionId}, got: ${sweptOldDoc.status}`);
    }
    if (!sweptOldDoc.abandoned_at) {
      throw new Error('Missing abandoned_at timestamp on abandoned session.');
    }

    // Verify recent session is STILL ACTIVE
    const recentDoc = await sessionService.getSessionById(recentSessionId);
    if (recentDoc.status !== SESSION_STATUS.ACTIVE) {
      throw new Error(`Recent session should still be ACTIVE, got: ${recentDoc.status}`);
    }

    // Verify audit log has SESSION_ABANDONED_TIMEOUT
    const timeoutAudit = await db.collection('audit_logs').where('event_type', '==', 'SESSION_ABANDONED_TIMEOUT').get();
    if (timeoutAudit.empty) {
      throw new Error('Expected SESSION_ABANDONED_TIMEOUT in audit_logs.');
    }

    console.log(`✅ Test 9 PASSED: Inactivity sweeper marked idle session [${oldSessionId}] as ABANDONED while preserving active sessions.`);

    console.log('\n================================================================');
    console.log('🎉 ALL SESSION LIFECYCLE & SWEEPER TESTS PASSED! (SG-019)');
    console.log('================================================================\n');
  } finally {
    server.close();
  }
}

if (require.main === module) {
  runSessionLifecycleTests().catch((err) => {
    console.error('\n❌ SESSION LIFECYCLE TEST SUITE FAILED:', err);
    process.exit(1);
  });
}

module.exports = runSessionLifecycleTests;
