const { db } = require('../src/config/firebase');
const { SESSION_STATUS } = require('../src/constants/sessionStatus');
const cashierService = require('../src/services/cashier.service');
const sandboxPaymentAdapter = require('../src/services/sandboxPaymentAdapter');

async function run() {
  let passed = 0;
  let failed = 0;
  const assert = (cond, msg) => {
    if (cond) { console.log(`  ✅ PASS: ${msg}`); passed++; } else { console.error(`  ❌ FAIL: ${msg}`); failed++; }
  };
  const stamp = Date.now();
  const stockOf = async (barcode) => (await db.collection('products').doc(barcode).get()).data().stock_quantity;

  const products = {
    a: { barcode: `1000000${String(stamp).slice(-6)}`, stock_quantity: 10 },
    b: { barcode: `2000000${String(stamp).slice(-6)}`, stock_quantity: 1 },
  };
  for (const p of Object.values(products)) {
    await db.collection('products').doc(p.barcode).set({ ...p, name: 'Stock Test', unit_price: 100, price: 100, is_active: true });
  }
  const session = (id, items, total) => ({
    session_id: id, customer_uid: `cust_${stamp}`, store_id: 'store_isb_f7',
    status: SESSION_STATUS.PENDING_PAYMENT, is_locked: true, items, total_amount: total,
    start_time: new Date().toISOString(),
  });

  console.log('\n--- Cash settlement decrements stock (never below zero) ---');
  const cashId = `SE-STK-CASH-${stamp}`;
  await db.collection('shopping_sessions').doc(cashId).set(session(cashId, [
    { barcode: products.a.barcode, quantity: 3, total_price: 300 },
    { barcode: products.b.barcode, quantity: 2, total_price: 200 },
    { barcode: products.a.barcode, quantity: 1, total_price: 100 },
  ], 600));
  await cashierService.verifyPayment({ sessionId: cashId, paymentMethod: 'CASH', cashReceived: 600, cashierUid: `csh_${stamp}` });
  assert(await stockOf(products.a.barcode) === 6, 'Product A: 10 - (3 + 1) = 6');
  assert(await stockOf(products.b.barcode) === 0, 'Product B: 1 - 2 clamps at 0');

  console.log('\n--- Rejected settlement leaves stock unchanged ---');
  try {
    await cashierService.verifyPayment({ sessionId: cashId, paymentMethod: 'CASH', cashReceived: 600, cashierUid: `csh_${stamp}` });
  } catch (_) { /* already paid */ }
  assert(await stockOf(products.a.barcode) === 6, 'Second settlement of a paid session does not decrement again');

  console.log('\n--- Wallet payment COMPLETED decrements stock ---');
  const walletId = `SE-STK-WAL-${stamp}`;
  await db.collection('shopping_sessions').doc(walletId).set(session(walletId, [
    { barcode: products.a.barcode, quantity: 2, total_price: 200 },
  ], 200));
  const wallet = await sandboxPaymentAdapter.instantPay({ sessionId: walletId, customerUid: `cust_${stamp}`, gateway: 'JAZZCASH', mobileNumber: '03221234567' });
  assert(wallet.success === true, 'Wallet payment succeeded');
  assert(await stockOf(products.a.barcode) === 4, 'Product A: 6 - 2 = 4 after wallet payment');

  console.log('\n--- Failed wallet payment leaves stock unchanged ---');
  const failId = `SE-STK-FAIL-${stamp}`;
  await db.collection('shopping_sessions').doc(failId).set(session(failId, [
    { barcode: products.a.barcode, quantity: 1, total_price: 100 },
  ], 100));
  const failedPay = await sandboxPaymentAdapter.instantPay({ sessionId: failId, customerUid: `cust_${stamp}`, gateway: 'JAZZCASH', mobileNumber: '03220000999' });
  assert(failedPay.success === false, 'Wallet payment failed (insufficient funds)');
  assert(await stockOf(products.a.barcode) === 4, 'Stock unchanged after a failed payment');

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed\n`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => { console.error('Test execution fatal error:', err); process.exit(1); });
