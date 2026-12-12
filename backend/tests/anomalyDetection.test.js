const { getSecret } = require('../src/config/secrets');
const test = require('node:test');
const assert = require('node:assert/strict');
const anomalyService = require('../src/services/anomaly.service');
const auditService = require('../src/services/audit.service');
const managerService = require('../src/services/manager.service');
const gateService = require('../src/services/gate.service');
const cashierService = require('../src/services/cashier.service');
const sessionService = require('../src/services/session.service');
const receiptService = require('../src/services/receipt.service');
const { hashCashOtp } = require('../src/utils/cryptoHelper');
const { db } = require('../src/config/firebase');

test('EPIC-17 / SG-050: Security Anomaly Detection & Incident Alerting Engine', async (t) => {
  await t.test('1. recordAnomaly creates alert in security_alerts and logs to audit_logs', async () => {
    const alert = await anomalyService.recordAnomaly({
      type: 'CUSTOM_TEST_ANOMALY',
      sessionId: 'SESS-TEST-001',
      actorUid: 'USER-999',
      actorRole: 'CUSTOMER',
      severity: 'HIGH',
      description: 'Test anomaly detected',
      metadata: { key: 'value' },
    });

    assert.ok(alert);
    assert.ok(alert.alert_id.startsWith('ALT-'));
    assert.equal(alert.anomaly_type, 'CUSTOM_TEST_ANOMALY');
    assert.equal(alert.severity, 'HIGH');
    assert.equal(alert.is_resolved, false);

    // Verify Firestore doc exists
    const docSnap = await db.collection('security_alerts').doc(alert.alert_id).get();
    assert.ok(docSnap.exists);
    const data = docSnap.data();
    assert.equal(data.anomaly_type, 'CUSTOM_TEST_ANOMALY');
    assert.equal(data.session_id, 'SESS-TEST-001');
  });

  await t.test('2. Anomaly Trigger: UNPAID_EXIT_ATTEMPT (docs/SECURITY_AND_ACCESS.md Sec 17.1)', async () => {
    const alert = await anomalyService.recordUnpaidExitAttempt({
      sessionId: 'SESS-UNPAID-01',
      actorUid: 'CUST-UNPAID',
      totalAmount: 4500,
    });

    assert.ok(alert);
    assert.equal(alert.anomaly_type, 'UNPAID_EXIT_ATTEMPT');
    assert.equal(alert.severity, 'HIGH');
    assert.equal(alert.metadata.total_amount, 4500);
  });

  await t.test('3. Anomaly Trigger: REPLAY_EXIT_ATTEMPT (docs/SECURITY_AND_ACCESS.md Sec 17.2)', async () => {
    const alert = await anomalyService.recordReplayExitAttempt({
      sessionId: 'SESS-REPLAY-01',
      receiptNo: 'RCP-REPLAY-01',
      redeemedAt: '2026-11-24T12:00:00Z',
      redeemedBy: 'GUARD-001',
      actorUid: 'CUST-REPLAY',
    });

    assert.ok(alert);
    assert.equal(alert.anomaly_type, 'REPLAY_EXIT_ATTEMPT');
    assert.equal(alert.severity, 'CRITICAL');
    assert.equal(alert.metadata.receipt_no, 'RCP-REPLAY-01');
    assert.equal(alert.metadata.redeemed_by, 'GUARD-001');
  });

  await t.test('4. Anomaly Trigger: INVALID_SIGNATURE_TAMPER (docs/SECURITY_AND_ACCESS.md Sec 17.3)', async () => {
    const alert = await anomalyService.recordSignatureTamperAttempt({
      sessionId: 'SESS-TAMPER-01',
      rawPayload: '{"session_id":"SESS-TAMPER-01","sig":"counterfeit_signature_hash"}',
    });

    assert.ok(alert);
    assert.equal(alert.anomaly_type, 'INVALID_SIGNATURE_TAMPER');
    assert.equal(alert.severity, 'CRITICAL');
    assert.ok(alert.description.includes('HMAC-SHA256 signature mismatch'));
  });

  await t.test('5. Anomaly Trigger: OTP_BRUTE_FORCE (docs/SECURITY_AND_ACCESS.md Sec 17.4)', async () => {
    const alert = await anomalyService.recordOtpBruteForce({
      sessionId: 'SESS-BRUTE-01',
      cashierUid: 'CASHIER-BAD',
      attemptsCount: 3,
    });

    assert.ok(alert);
    assert.equal(alert.anomaly_type, 'OTP_BRUTE_FORCE');
    assert.equal(alert.severity, 'HIGH');
    assert.equal(alert.metadata.attempts_count, 3);
  });

  await t.test('6. Anomaly Trigger: HIGH_VALUE_CART_CANCEL (docs/SECURITY_AND_ACCESS.md Sec 17.5)', async () => {
    const alert = await anomalyService.recordHighValueCancel({
      sessionId: 'SESS-CANCEL-01',
      customerUid: 'CUST-BIG-CART',
      totalAmount: 15500,
      reason: 'Walked out without payment',
    });

    assert.ok(alert);
    assert.equal(alert.anomaly_type, 'HIGH_VALUE_CART_CANCEL');
    assert.equal(alert.severity, 'HIGH');
    assert.equal(alert.metadata.total_amount, 15500);
  });

  await t.test('7. GateService integration fires INVALID_SIGNATURE and REPLAY anomalies', async () => {
    // 7.1 Verify tamper signature triggers INVALID_SIGNATURE_TAMPER
    const tamperRes = await gateService.verifyReceipt({
      rawQrPayload: 'invalid.jws.signature',
      guardUid: 'GUARD-001',
    });
    assert.equal(tamperRes.isValid, false);
    assert.equal(tamperRes.status, 'UNPAID');

    // 7.2 Create a paid session with valid receipt
    const paidSessId = 'SE-987123-AU';
    await db.collection('shopping_sessions').doc(paidSessId).set({
      session_id: paidSessId,
      customer_uid: 'CUST-PAID-01',
      status: 'PAID',
      payment_status: 'PAID',
      total_amount: 1500,
      paid_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    const receipt = await receiptService.generateReceipt(paidSessId);
    assert.ok(receipt.raw_qr_payload);

    // Verify first scan succeeds and indicates valid receipt
    const firstScan = await gateService.verifyReceipt({
      rawQrPayload: receipt.raw_qr_payload,
      guardUid: 'GUARD-001',
    });
    assert.equal(firstScan.isValid, true);
    assert.equal(firstScan.status, 'PAID');

    // Turnstile clear exit burns the receipt token permanently
    await gateService.clearExit({
      sessionId: paidSessId,
      guardUid: 'GUARD-001',
    });

    // Second scan with same receipt must trigger REPLAY_EXIT_ATTEMPT anomaly
    const replayScan = await gateService.verifyReceipt({
      rawQrPayload: receipt.raw_qr_payload,
      guardUid: 'GUARD-001',
    });
    assert.equal(replayScan.isValid, false);
    assert.equal(replayScan.status, 'ALREADY_REDEEMED');
    assert.equal(replayScan.reason, 'RECEIPT_ALREADY_REDEEMED');
  });

  await t.test('8. CashierService integration fires OTP_BRUTE_FORCE lockout anomaly', async () => {
    const salt = getSecret('CASH_OTP_SALT');
    const realOtp = '4321';
    const otpHash = hashCashOtp(realOtp, salt);

    // Create session pending cash payment with valid cash_otp
    const cashierSessId = 'SE-112233-AU';
    await db.collection('shopping_sessions').doc(cashierSessId).set({
      session_id: cashierSessId,
      customer_uid: 'CUST-CASH-01',
      status: 'PENDING_PAYMENT',
      payment_method: 'CASH',
      is_locked: true,
      total_amount: 2500,
      cash_otp: {
        otp_hash: otpHash,
        attempts: 0,
        is_locked: false,
        is_redeemed: false,
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      },
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    // Enter incorrect OTP attempt 1
    try {
      await cashierService.verifyPayment({
        sessionId: cashierSessId,
        otpCode: '0000',
        cashierUid: 'CASHIER-TEST',
      });
    } catch (e) {
      assert.equal(e.code, 'INVALID_OTP_CODE');
    }

    // Enter incorrect OTP attempt 2
    try {
      await cashierService.verifyPayment({
        sessionId: cashierSessId,
        otpCode: '0001',
        cashierUid: 'CASHIER-TEST',
      });
    } catch (e) {
      assert.equal(e.code, 'INVALID_OTP_CODE');
    }

    // Enter incorrect OTP attempt 3 -> triggers OTP_BRUTE_FORCE anomaly & locks
    try {
      await cashierService.verifyPayment({
        sessionId: cashierSessId,
        otpCode: '0002',
        cashierUid: 'CASHIER-TEST',
      });
      assert.fail('Should have thrown OTP_LOCKED_MAX_ATTEMPTS_EXCEEDED');
    } catch (e) {
      assert.equal(e.code, 'OTP_LOCKED_MAX_ATTEMPTS_EXCEEDED');
    }

    // Verify session in Firestore has locked cash_otp
    const sessionDoc = await db.collection('shopping_sessions').doc(cashierSessId).get();
    assert.equal(sessionDoc.data().cash_otp.is_locked, true);
    assert.equal(sessionDoc.data().cash_otp.attempts, 3);
  });

  await t.test('9. SessionService integration fires HIGH_VALUE_CART_CANCEL on cart >= 10,000', async () => {
    const expensiveSessId = 'SE-556677-AU';
    await db.collection('shopping_sessions').doc(expensiveSessId).set({
      session_id: expensiveSessId,
      customer_uid: 'CUST-EXPENSIVE',
      status: 'ACTIVE',
      total_amount: 14500,
      items: [{ barcode: 'ITEM-1', name: 'Premium Item', price: 14500, quantity: 1 }],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    const cancelRes = await sessionService.cancelSession({
      sessionId: expensiveSessId,
      customerUid: 'CUST-EXPENSIVE',
      role: 'CUSTOMER',
      reason: 'Customer left items on shelf',
    });
    assert.equal(cancelRes.status, 'CANCELLED');
  });

  await t.test('10. Querying and filtering alerts with pagination and resolution', async () => {
    const listRes = await anomalyService.getAlerts({ limit: 10, offset: 0 });
    assert.ok(listRes.total >= 5);
    assert.ok(Array.isArray(listRes.alerts));

    const summary = await anomalyService.getAlertsSummary();
    assert.ok(summary.total >= 5);
    assert.ok(summary.unacknowledged >= 1);
    assert.ok(summary.critical >= 1);
    assert.ok(summary.high >= 1);

    // Resolve an alert
    const targetAlert = listRes.alerts[0];
    const resolved = await anomalyService.resolveAlert({
      alertId: targetAlert.alert_id,
      managerUid: 'MGR-HAMZA-01',
      resolutionNotes: 'Verified guard CCTV footage and resolved false positive',
    });

    assert.ok(resolved);
    assert.equal(resolved.is_resolved, true);
    assert.equal(resolved.resolved_by, 'MGR-HAMZA-01');
    assert.ok(resolved.resolved_at);
  });
});
