const http = require('http');
const app = require('../src/app');
const auditService = require('../src/services/audit.service');
const { AUDIT_EVENT_TYPE, AUDIT_ACTION } = require('../src/constants/auditEvents');
const { auth } = require('../src/config/firebase');

/**
 * Automated Integration Test Suite for SG-049:
 * Centralized Backend Audit Logging Service (EPIC-17)
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 12.4 & 21
 */
async function runTests() {
  console.log('\n================================================================');
  console.log('🚀 RUNNING SG-049 CENTRALIZED AUDIT LOGGING SERVICE TESTS');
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

    // Setup Test Users with Roles
    const managerUser = await auth.createUser({ email: `mgr_audit_${timestamp}@scango.pk` });
    await auth.setCustomUserClaims(managerUser.uid, { role: 'STORE_MANAGER' });
    const managerToken = managerUser.uid;

    const cashierUser = await auth.createUser({ email: `cashier_audit_${timestamp}@scango.pk` });
    await auth.setCustomUserClaims(cashierUser.uid, { role: 'CASHIER' });
    const cashierToken = cashierUser.uid;

    const customerUser = await auth.createUser({ email: `cust_audit_${timestamp}@scango.pk` });
    await auth.setCustomUserClaims(customerUser.uid, { role: 'CUSTOMER' });
    const customerToken = customerUser.uid;

    // SECTION 1: AuditService Core Primitives
    console.log('\n--- SECTION 1: AuditService Core Logging Methods ---');

    const testSessionId = `SE-AUDIT-${timestamp}`;
    const log1 = await auditService.logEvent({
      sessionId: testSessionId,
      actorUid: customerUser.uid,
      actorRole: 'CUSTOMER',
      eventType: AUDIT_EVENT_TYPE.SESSION_EVENT,
      action: AUDIT_ACTION.SESSION_STARTED,
      details: { cart_value: 0, items_count: 0 },
      ip: '192.168.1.10',
      userAgent: 'ScanGo-Android/1.0',
    });

    assert(log1 && log1.log_id.startsWith('AUD-'), 'logEvent generates standard AUD- prefixed log_id');
    assert(log1.session_id === testSessionId, 'logEvent correctly records session_id');
    assert(log1.actor_uid === customerUser.uid, 'logEvent stores actor_uid');
    assert(log1.actor_role === 'CUSTOMER', 'logEvent stores actor_role');
    assert(log1.event_type === AUDIT_EVENT_TYPE.SESSION_EVENT, 'logEvent categorizes event_type');
    assert(log1.action === AUDIT_ACTION.SESSION_STARTED, 'logEvent stores action');
    assert(log1.ip_address === '192.168.1.10', 'logEvent stores IP address');
    assert(log1.user_agent === 'ScanGo-Android/1.0', 'logEvent stores User-Agent');
    assert(typeof log1.timestamp === 'string', 'logEvent writes ISO timestamp');

    // Security Alert logging
    const alert1 = await auditService.logSecurityAlert({
      sessionId: testSessionId,
      actorUid: customerUser.uid,
      actorRole: 'CUSTOMER',
      action: AUDIT_ACTION.EXIT_ATTEMPT_UNPAID_CART,
      severity: 'CRITICAL',
      details: { attempted_exit_turnstile: 'TURNSTILE_01', basket_total: 5400.0 },
    });

    assert(alert1.event_type === AUDIT_EVENT_TYPE.SECURITY_ALERT, 'logSecurityAlert forces SECURITY_ALERT event_type');
    assert(alert1.action === AUDIT_ACTION.EXIT_ATTEMPT_UNPAID_CART, 'logSecurityAlert records security action');
    assert(alert1.details.severity === 'CRITICAL', 'logSecurityAlert preserves security severity level');

    // getLogById check
    const fetchedLog = await auditService.getLogById(log1.log_id);
    assert(fetchedLog && fetchedLog.log_id === log1.log_id, 'getLogById accurately retrieves record by log_id');

    const nonExistent = await auditService.getLogById('NON_EXISTENT_AUDIT_LOG_999');
    assert(nonExistent === null, 'getLogById returns null for unknown log ID');

    // queryLogs filter checks
    const queryBySession = await auditService.queryLogs({ sessionId: testSessionId });
    assert(queryBySession.total >= 2, 'queryLogs correctly filters by sessionId');
    assert(queryBySession.logs.some((l) => l.action === AUDIT_ACTION.SESSION_STARTED), 'contains session started event');
    assert(queryBySession.logs.some((l) => l.action === AUDIT_ACTION.EXIT_ATTEMPT_UNPAID_CART), 'contains security alert event');

    const queryAlerts = await auditService.queryLogs({
      sessionId: testSessionId,
      eventType: AUDIT_EVENT_TYPE.SECURITY_ALERT,
    });
    assert(queryAlerts.total === 1, 'queryLogs filters strictly by eventType');
    assert(queryAlerts.logs[0].action === AUDIT_ACTION.EXIT_ATTEMPT_UNPAID_CART, 'alert query returns matching action');

    // SECTION 2: Manager Audit Log REST Endpoints RBAC Security
    console.log('\n--- SECTION 2: Manager Audit Log Endpoints RBAC Security ---');

    const unauthRes = await makeRequest('GET', '/manager/audit-logs');
    assert(unauthRes.status === 401, 'Rejects unauthenticated request with 401');

    const custRes = await makeRequest('GET', '/manager/audit-logs', null, {
      Authorization: `Bearer ${customerToken}`,
    });
    assert(custRes.status === 403, 'Rejects CUSTOMER role with 403 FORBIDDEN');

    const cashierRes = await makeRequest('GET', '/manager/audit-logs', null, {
      Authorization: `Bearer ${cashierToken}`,
    });
    assert(cashierRes.status === 403, 'Rejects CASHIER role with 403 FORBIDDEN');

    const managerRes = await makeRequest('GET', '/manager/audit-logs', null, {
      Authorization: `Bearer ${managerToken}`,
    });
    assert(managerRes.status === 200, 'Authorizes STORE_MANAGER with 200 OK');
    assert(managerRes.body.success === true, 'Returns standard success response');
    assert(Array.isArray(managerRes.body.data.logs), 'Returns logs array');
    assert(typeof managerRes.body.data.total === 'number', 'Returns total count');

    // SECTION 3: Query Parameter Filtering & Single Record Endpoint
    console.log('\n--- SECTION 3: Query Filtering & Single Log Fetching ---');

    const filteredApiRes = await makeRequest(
      'GET',
      `/manager/audit-logs?session_id=${testSessionId}&event_type=${AUDIT_EVENT_TYPE.SECURITY_ALERT}`,
      null,
      { Authorization: `Bearer ${managerToken}` }
    );
    assert(filteredApiRes.status === 200, 'Filtered audit query returns 200 OK');
    assert(filteredApiRes.body.data.logs.length === 1, 'API query filter returns 1 security alert');
    assert(
      filteredApiRes.body.data.logs[0].action === AUDIT_ACTION.EXIT_ATTEMPT_UNPAID_CART,
      'API query returns exact security action'
    );

    // Single log fetch via API
    const singleRes = await makeRequest('GET', `/manager/audit-logs/${log1.log_id}`, null, {
      Authorization: `Bearer ${managerToken}`,
    });
    assert(singleRes.status === 200, 'GET /manager/audit-logs/:id returns 200 OK');
    assert(singleRes.body.data.log_id === log1.log_id, 'Returns exact audit log object matching ID');
    assert(singleRes.body.data.actor_role === 'CUSTOMER', 'Returns actor role metadata');

    const singleNotFound = await makeRequest('GET', '/manager/audit-logs/UNKNOWN_LOG_ID_404', null, {
      Authorization: `Bearer ${managerToken}`,
    });
    assert(singleNotFound.status === 404, 'GET /manager/audit-logs/:id returns 404 on unknown ID');
    assert(singleNotFound.body.error.code === 'LOG_NOT_FOUND', 'Returns LOG_NOT_FOUND error code');

  } catch (error) {
    console.error('Test execution failed with unexpected error:', error);
    failed++;
  } finally {
    server.close();
    console.log('\n================================================================');
    console.log(`SUMMARY: ${passed} passed, ${failed} failed`);
    console.log('================================================================\n');
    process.exit(failed > 0 ? 1 : 0);
  }
}

runTests();
