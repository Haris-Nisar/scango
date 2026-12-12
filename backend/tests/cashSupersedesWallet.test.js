const assert = require('node:assert/strict');
const { db } = require('../src/config/firebase');
const { SESSION_STATUS } = require('../src/constants/sessionStatus');
const cashierService = require('../src/services/cashier.service');

/**
 * Cash / card settlement at the counter must succeed when the session only has
 * an unfinished (INITIATED) wallet transaction; that transaction is CANCELLED.
 */
async function seed(sessionId, txnId, txnStatus) {
  await db.collection('shopping_sessions').doc(sessionId).set({
    session_id: sessionId,
    customer_uid: 'cust_supersede',
    status: SESSION_STATUS.PENDING_PAYMENT,
    is_locked: true,
    total_amount: 500,
    payment_status: 'INITIATED',
    transaction_id: txnId,
    items: [],
  });
  await db.collection('transactions').doc(txnId).set({
    transaction_id: txnId, session_id: sessionId, status: txnStatus, amount: 500, gateway: 'JAZZCASH',
  });
}

(async () => {
  try {
    await seed('SE-900001-AU', 'JC-SUPERSEDE-1', 'INITIATED');
    const res = await cashierService.verifyPayment({
      sessionId: 'SE-900001-AU', paymentMethod: 'CASH', cashReceived: 1000, cashierUid: 'cashier_t1',
    });
    assert.equal(res.status, SESSION_STATUS.PAID);
    const session = (await db.collection('shopping_sessions').doc('SE-900001-AU').get()).data();
    assert.equal(session.status, SESSION_STATUS.PAID);
    assert.equal(session.payment_status, 'PAID');
    assert.equal(session.payment_method, 'CASH');
    const txn = (await db.collection('transactions').doc('JC-SUPERSEDE-1').get()).data();
    assert.equal(txn.status, 'CANCELLED');
    assert.equal(txn.cancel_reason, 'SUPERSEDED_BY_COUNTER_PAYMENT');
    assert.equal(txn.cancelled_by, 'cashier_t1');
    console.log('✅ Test 1 PASSED: cash settles over an INITIATED wallet txn, which is marked CANCELLED');

    await seed('SE-900002-AU', 'EP-SUPERSEDE-2', 'COMPLETED');
    await assert.rejects(
      cashierService.verifyPayment({ sessionId: 'SE-900002-AU', paymentMethod: 'CASH', cashReceived: 500, cashierUid: 'cashier_t1' }),
      err => err.code === 'PAYMENT_IN_PROGRESS' && err.statusCode === 409,
    );
    const txn2 = (await db.collection('transactions').doc('EP-SUPERSEDE-2').get()).data();
    assert.equal(txn2.status, 'COMPLETED');
    console.log('✅ Test 2 PASSED: a COMPLETED wallet txn still blocks counter settlement (409)');

    await seed('SE-900003-AU', 'JC-SUPERSEDE-3', 'INITIATED');
    await assert.rejects(
      cashierService.verifyPayment({ sessionId: 'SE-900003-AU', paymentMethod: 'CASH', cashReceived: 100, cashierUid: 'cashier_t1' }),
      err => err.code === 'INSUFFICIENT_CASH_AMOUNT',
    );
    const txn3 = (await db.collection('transactions').doc('JC-SUPERSEDE-3').get()).data();
    assert.equal(txn3.status, 'INITIATED');
    console.log('✅ Test 3 PASSED: a rejected counter settlement leaves the wallet txn untouched');
    console.log('🎉 ALL CASH-SUPERSEDES-WALLET TESTS PASSED SUCCESSFULLY!');
    process.exit(0);
  } catch (err) {
    console.error('❌ FAIL:', err);
    process.exit(1);
  }
})();
