const { db } = require('../src/config/firebase');
const { SESSION_STATUS } = require('../src/constants/sessionStatus');
const cashierService = require('../src/services/cashier.service');

async function run() {
  let passed = 0;
  let failed = 0;
  const assert = (cond, msg) => {
    if (cond) { console.log(`  ✅ PASS: ${msg}`); passed++; } else { console.error(`  ❌ FAIL: ${msg}`); failed++; }
  };
  const stamp = Date.now();
  const cashier = `csh_${stamp}`;
  const newSession = async (id, extra = {}) => db.collection('shopping_sessions').doc(id).set({
    session_id: id, customer_uid: `cust_${stamp}`, store_id: 'store_isb_f7',
    status: SESSION_STATUS.PENDING_PAYMENT, is_locked: true,
    items: [{ product_id: 'p1', quantity: 1, total_price: 450 }], total_amount: 450, ...extra,
  });
  const txnsFor = async (sessionId) => (await db.collection('transactions').where('session_id', '==', sessionId).get()).docs.map(d => d.data());

  console.log('\n--- Cash settlement writes a COMPLETED CASH transaction ---');
  const cashId = `SE-TXN-CASH-${stamp}`;
  await newSession(cashId);
  const cashResult = await cashierService.verifyPayment({ sessionId: cashId, paymentMethod: 'CASH', cashReceived: 500, cashierUid: cashier });
  const cashTxns = await txnsFor(cashId);
  assert(cashTxns.length === 1, 'Exactly one transaction recorded for the cash sale');
  const cashTxn = cashTxns[0] || {};
  assert(cashTxn.status === 'COMPLETED' && cashTxn.gateway === 'CASH' && cashTxn.payment_method === 'CASH', 'Status COMPLETED, gateway/payment_method CASH');
  assert(cashTxn.amount === 450 && cashTxn.cash_received === 500 && cashTxn.change_returned === 50, 'Amount, cash received and change recorded');
  assert(cashTxn.customer_uid === `cust_${stamp}` && cashTxn.cashier_uid === cashier, 'Customer and cashier UIDs recorded');
  assert(/^TXN-CS-/.test(cashTxn.transaction_id) && cashTxn.created_at && cashTxn.completed_at, 'Transaction ID and timestamps set');
  assert(cashResult.transaction_id === cashTxn.transaction_id, 'API result returns the transaction ID');
  const cashSession = (await db.collection('shopping_sessions').doc(cashId).get()).data();
  assert(cashSession.transaction_id === cashTxn.transaction_id, 'Session points to the counter transaction');
  assert(cashSession.payment_method === 'CASH' && cashSession.cash_received === 500 && cashSession.cashier_uid === cashier
    && cashSession.amount_settled === 450, 'Existing session settlement fields unchanged');

  console.log('\n--- Card settlement writes a COMPLETED CARD transaction ---');
  const cardId = `SE-TXN-CARD-${stamp}`;
  await newSession(cardId);
  await cashierService.verifyPayment({ sessionId: cardId, paymentMethod: 'PHYSICAL_CARD', cashierUid: cashier });
  const cardTxn = (await txnsFor(cardId))[0] || {};
  assert(cardTxn.gateway === 'CARD' && cardTxn.payment_method === 'CARD' && cardTxn.status === 'COMPLETED', 'Card sale recorded as CARD, COMPLETED');
  assert(cardTxn.cash_received === null && /^TXN-CD-/.test(cardTxn.transaction_id), 'Card transaction has no cash_received');
  const cardSession = (await db.collection('shopping_sessions').doc(cardId).get()).data();
  assert(cardSession.payment_method === 'PHYSICAL_CARD', 'Session keeps PHYSICAL_CARD payment_method');

  console.log('\n--- Counter settlement over an unfinished wallet payment ---');
  const walletTxnId = `TXN-JC-${stamp}-ABC`;
  const supId = `SE-TXN-SUP-${stamp}`;
  await db.collection('transactions').doc(walletTxnId).set({ transaction_id: walletTxnId, session_id: supId, status: 'INITIATED', gateway: 'JAZZCASH', amount: 450 });
  await newSession(supId, { payment_status: 'INITIATED', transaction_id: walletTxnId });
  await cashierService.verifyPayment({ sessionId: supId, paymentMethod: 'CASH', cashReceived: 450, cashierUid: cashier });
  const supTxns = await txnsFor(supId);
  assert(supTxns.find(t => t.transaction_id === walletTxnId)?.status === 'CANCELLED', 'Wallet transaction is CANCELLED');
  assert(supTxns.some(t => t.gateway === 'CASH' && t.status === 'COMPLETED'), 'Cash transaction is COMPLETED');
  const supSession = (await db.collection('shopping_sessions').doc(supId).get()).data();
  assert(supSession.superseded_transaction_id === walletTxnId, 'Session keeps the superseded wallet transaction ID');

  console.log('\n--- Failed settlement writes no transaction ---');
  const shortId = `SE-TXN-SHORT-${stamp}`;
  await newSession(shortId);
  try { await cashierService.verifyPayment({ sessionId: shortId, paymentMethod: 'CASH', cashReceived: 100, cashierUid: cashier }); } catch (_) { /* expected */ }
  assert((await txnsFor(shortId)).length === 0, 'Insufficient cash leaves no transaction');

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed\n`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => { console.error('Test execution fatal error:', err); process.exit(1); });
