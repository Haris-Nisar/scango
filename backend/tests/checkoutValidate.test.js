/**
 * Automated Test Suite for Server-Side Cart Freeze & Validation Endpoint (SG-028)
 * Endpoint: POST /api/v1/checkout/validate
 *
 * Verifies:
 * - Authentication & RBAC guards (401, 403)
 * - Validation of session_id and customer ownership (400, 403, 404)
 * - Prevention of checkout on empty carts (400 CART_EMPTY)
 * - State machine boundaries (rejecting non-ACTIVE sessions)
 * - Live inventory stock verification (400 INSUFFICIENT_STOCK)
 * - Inactive product exclusion (400 PRODUCT_INACTIVE)
 * - Authoritative price recalculation and 18% FBR GST calculation
 * - Transition to PENDING_PAYMENT with is_locked: true and frozen_at timestamp
 * - Verification of BR-03 Cart Immutability on frozen sessions
 * - Recording of CHECKOUT_INIT audit log
 * - Idempotency on repeated validation
 */

const http = require('http');
const app = require('../src/app');
const { db, auth } = require('../src/config/firebase');
const { SESSION_STATUS } = require('../src/constants/sessionStatus');

function httpRequest({ port, method, path, headers = {}, body = null }) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const json = data ? JSON.parse(data) : {};
          resolve({ status: res.statusCode, body: json });
        } catch (e) {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    });

    req.on('error', reject);
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('\n================================================================');
  console.log('🚀 Starting SG-028 Cart Freeze & Checkout Validation Tests...');
  console.log('================================================================\n');

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  console.log(`[TEST] Test server listening on ephemeral port: ${port}`);

  try {
    // 0. Seed Test Users & Products in in-memory Firebase
    const customerUid = 'cust_hamza_901';
    const otherCustomerUid = 'cust_tariq_902';
    const cashierUid = 'staff_cashier_903';

    await auth.setCustomUserClaims(customerUid, { role: 'CUSTOMER' });
    await auth.setCustomUserClaims(otherCustomerUid, { role: 'CUSTOMER' });
    await auth.setCustomUserClaims(cashierUid, { role: 'CASHIER' });

    // Seed test products in Firestore
    const barcodeSpices = '8964000101114'; // Shan Biryani Masala (Stock: 250, Price: 130)
    const barcodeMilk = '8964000301019'; // Olper's Milk 1L (Stock: 100, Price: 290)
    const barcodeLowStock = '8964000501013'; // Dalda Cooking Oil (Stock: 2, Price: 580)
    const barcodeInactive = '8964000999999'; // Discontinued item

    await db.collection('products').doc(barcodeSpices).set({
      barcode: barcodeSpices,
      name: 'Shan Biryani Masala 50g',
      price: 130.0,
      stock_quantity: 250,
      tax_rate: 0.18,
      category: 'Spices & Recipe Mixes',
      unit: 'pack',
      is_active: true,
    });

    await db.collection('products').doc(barcodeMilk).set({
      barcode: barcodeMilk,
      name: "Olper's Full Cream Milk 1L",
      price: 290.0,
      stock_quantity: 100,
      tax_rate: 0.18,
      category: 'Dairy & Eggs',
      unit: 'tetrapack',
      is_active: true,
    });

    await db.collection('products').doc(barcodeLowStock).set({
      barcode: barcodeLowStock,
      name: 'Dalda Cooking Oil 1L',
      price: 580.0,
      stock_quantity: 2, // low stock!
      tax_rate: 0.18,
      category: 'Pantry & Staples',
      unit: 'bottle',
      is_active: true,
    });

    await db.collection('products').doc(barcodeInactive).set({
      barcode: barcodeInactive,
      name: 'Discontinued Snack 100g',
      price: 90.0,
      stock_quantity: 50,
      tax_rate: 0.18,
      is_active: false, // inactive!
    });

    // 1. Unauthenticated check
    console.log('[TEST] Test 1: POST /api/v1/checkout/validate without token');
    const res1 = await httpRequest({
      port,
      method: 'POST',
      path: '/api/v1/checkout/validate',
      body: { session_id: 'SE-999999-AU' },
    });
    if (res1.status !== 401) throw new Error(`Expected 401, got ${res1.status}`);
    console.log('✅ Test 1 PASSED: 401 returned for unauthenticated checkout request.');

    // 2. Role check (CASHIER role cannot checkout as customer)
    console.log('[TEST] Test 2: Role check (CASHIER attempting customer checkout)');
    const res2 = await httpRequest({
      port,
      method: 'POST',
      path: '/api/v1/checkout/validate',
      headers: { Authorization: `Bearer ${cashierUid}` },
      body: { session_id: 'SE-999999-AU' },
    });
    if (res2.status !== 403) throw new Error(`Expected 403, got ${res2.status}`);
    console.log('✅ Test 2 PASSED: 403 FORBIDDEN for non-CUSTOMER role.');

    // 3. Validation: Missing session_id
    console.log('[TEST] Test 3: Missing session_id in request body');
    const res3 = await httpRequest({
      port,
      method: 'POST',
      path: '/api/v1/checkout/validate',
      headers: { Authorization: `Bearer ${customerUid}` },
      body: {},
    });
    if (res3.status !== 400 || res3.body.error?.code !== 'VALIDATION_FAILED') {
      throw new Error(`Expected 400 VALIDATION_FAILED, got: ${JSON.stringify(res3.body)}`);
    }
    console.log('✅ Test 3 PASSED: 400 VALIDATION_FAILED for missing session_id.');

    // 4. Session not found
    console.log('[TEST] Test 4: Non-existent session ID');
    const res4 = await httpRequest({
      port,
      method: 'POST',
      path: '/api/v1/checkout/validate',
      headers: { Authorization: `Bearer ${customerUid}` },
      body: { session_id: 'SE-NONEXIST-AU' },
    });
    if (res4.status !== 404 || res4.body.error?.code !== 'SESSION_NOT_FOUND') {
      throw new Error(`Expected 404 SESSION_NOT_FOUND, got: ${JSON.stringify(res4.body)}`);
    }
    console.log('✅ Test 4 PASSED: 404 SESSION_NOT_FOUND returned.');

    // 5. Cross-customer ownership tampering
    console.log('[TEST] Test 5: Cross-customer tampering (User B checking out User A session)');
    const sessionOwnerA = 'SE-OWNER-A-AU';
    await db.collection('shopping_sessions').doc(sessionOwnerA).set({
      session_id: sessionOwnerA,
      customer_uid: customerUid,
      status: SESSION_STATUS.ACTIVE,
      is_locked: false,
      items: [{ barcode: barcodeSpices, quantity: 1, line_total: 130 }],
    });

    const res5 = await httpRequest({
      port,
      method: 'POST',
      path: '/api/v1/checkout/validate',
      headers: { Authorization: `Bearer ${otherCustomerUid}` },
      body: { session_id: sessionOwnerA },
    });
    if (res5.status !== 403 || res5.body.error?.code !== 'FORBIDDEN') {
      throw new Error(`Expected 403 FORBIDDEN, got: ${JSON.stringify(res5.body)}`);
    }
    console.log('✅ Test 5 PASSED: 403 FORBIDDEN on cross-customer tampering.');

    // 6. Empty cart validation
    console.log('[TEST] Test 6: Checking out an empty cart');
    const emptySessionId = 'SE-EMPTY-01-AU';
    await db.collection('shopping_sessions').doc(emptySessionId).set({
      session_id: emptySessionId,
      customer_uid: customerUid,
      status: SESSION_STATUS.ACTIVE,
      is_locked: false,
      items: [],
      subtotal: 0.0,
      total_amount: 0.0,
    });

    const res6 = await httpRequest({
      port,
      method: 'POST',
      path: '/api/v1/checkout/validate',
      headers: { Authorization: `Bearer ${customerUid}` },
      body: { session_id: emptySessionId },
    });
    if (res6.status !== 400 || res6.body.error?.code !== 'CART_EMPTY') {
      throw new Error(`Expected 400 CART_EMPTY, got: ${JSON.stringify(res6.body)}`);
    }
    console.log('✅ Test 6 PASSED: 400 CART_EMPTY prevented checkout on empty cart.');

    // 7. Non-ACTIVE session status (e.g. CANCELLED)
    console.log('[TEST] Test 7: Checking out a CANCELLED session');
    const cancelledSessionId = 'SE-CANCELLED-AU';
    await db.collection('shopping_sessions').doc(cancelledSessionId).set({
      session_id: cancelledSessionId,
      customer_uid: customerUid,
      status: SESSION_STATUS.CANCELLED,
      is_locked: true,
      items: [{ barcode: barcodeSpices, quantity: 1, line_total: 130 }],
    });

    const res7 = await httpRequest({
      port,
      method: 'POST',
      path: '/api/v1/checkout/validate',
      headers: { Authorization: `Bearer ${customerUid}` },
      body: { session_id: cancelledSessionId },
    });
    if (res7.status !== 400 || res7.body.error?.code !== 'INVALID_SESSION_STATE') {
      throw new Error(`Expected 400 INVALID_SESSION_STATE, got: ${JSON.stringify(res7.body)}`);
    }
    console.log('✅ Test 7 PASSED: 400 INVALID_SESSION_STATE enforced on CANCELLED session.');

    // 8. Insufficient Stock check (requested 5, available 2)
    console.log('[TEST] Test 8: Insufficient stock re-verification');
    const lowStockSessionId = 'SE-LOWSTOCK-AU';
    await db.collection('shopping_sessions').doc(lowStockSessionId).set({
      session_id: lowStockSessionId,
      customer_uid: customerUid,
      status: SESSION_STATUS.ACTIVE,
      is_locked: false,
      items: [{ barcode: barcodeLowStock, name: 'Dalda Cooking Oil 1L', quantity: 5, unit_price: 580 }],
    });

    const res8 = await httpRequest({
      port,
      method: 'POST',
      path: '/api/v1/checkout/validate',
      headers: { Authorization: `Bearer ${customerUid}` },
      body: { session_id: lowStockSessionId },
    });
    if (res8.status !== 400 || res8.body.error?.code !== 'INSUFFICIENT_STOCK') {
      throw new Error(`Expected 400 INSUFFICIENT_STOCK, got: ${JSON.stringify(res8.body)}`);
    }
    console.log('✅ Test 8 PASSED: 400 INSUFFICIENT_STOCK caught stock deficits at checkout freeze.');

    // 9. Inactive Product check
    console.log('[TEST] Test 9: Discontinued / inactive product in cart');
    const inactiveSessionId = 'SE-INACTIVE-AU';
    await db.collection('shopping_sessions').doc(inactiveSessionId).set({
      session_id: inactiveSessionId,
      customer_uid: customerUid,
      status: SESSION_STATUS.ACTIVE,
      is_locked: false,
      items: [{ barcode: barcodeInactive, name: 'Discontinued Snack', quantity: 1, unit_price: 90 }],
    });

    const res9 = await httpRequest({
      port,
      method: 'POST',
      path: '/api/v1/checkout/validate',
      headers: { Authorization: `Bearer ${customerUid}` },
      body: { session_id: inactiveSessionId },
    });
    if (res9.status !== 400 || res9.body.error?.code !== 'PRODUCT_INACTIVE') {
      throw new Error(`Expected 400 PRODUCT_INACTIVE, got: ${JSON.stringify(res9.body)}`);
    }
    console.log('✅ Test 9 PASSED: 400 PRODUCT_INACTIVE returned for inactive items.');

    // 10. Valid Cart Freeze & Transition to PENDING_PAYMENT
    console.log('[TEST] Test 10: Valid cart freeze and transition to PENDING_PAYMENT');
    const validSessionId = 'SE-VALID-CHK-AU';
    await db.collection('shopping_sessions').doc(validSessionId).set({
      session_id: validSessionId,
      customer_uid: customerUid,
      customer_name: 'Hamza Khan',
      status: SESSION_STATUS.ACTIVE,
      is_locked: false,
      items: [
        { barcode: barcodeSpices, quantity: 2, unit_price: 130.0 }, // 260
        { barcode: barcodeMilk, quantity: 1, unit_price: 290.0 }, // 290
      ],
      subtotal: 550.0,
      tax_amount: 99.0,
      total_amount: 649.0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    const res10 = await httpRequest({
      port,
      method: 'POST',
      path: '/api/v1/checkout/validate',
      headers: { Authorization: `Bearer ${customerUid}` },
      body: { session_id: validSessionId },
    });

    if (res10.status !== 200 || !res10.body.success) {
      throw new Error(`Expected 200 for valid checkout, got ${res10.status}: ${JSON.stringify(res10.body)}`);
    }

    const d10 = res10.body.data;
    if (d10.status !== 'PENDING_PAYMENT') throw new Error(`Expected status PENDING_PAYMENT, got ${d10.status}`);
    if (d10.is_locked !== true) throw new Error('Expected is_locked true');
    if (!d10.frozen_at) throw new Error('Expected frozen_at timestamp');
    if (d10.items_count !== 3) throw new Error(`Expected items_count 3, got ${d10.items_count}`);
    if (d10.subtotal !== 550.0) throw new Error(`Expected subtotal 550.0, got ${d10.subtotal}`);
    if (d10.tax_amount !== 99.0) throw new Error(`Expected tax_amount 99.0 (18%), got ${d10.tax_amount}`);
    if (d10.total_amount !== 649.0) throw new Error(`Expected total_amount 649.0, got ${d10.total_amount}`);
    if (!Array.isArray(d10.payment_pathways) || !d10.payment_pathways.includes('ONLINE_GATEWAY')) {
      throw new Error('Expected payment_pathways to include ONLINE_GATEWAY and CASH_COUNTER');
    }

    // Verify Firestore document update
    const docSnap = await db.collection('shopping_sessions').doc(validSessionId).get();
    const docData = docSnap.data();
    if (docData.status !== 'PENDING_PAYMENT' || docData.is_locked !== true) {
      throw new Error('Firestore document not updated to PENDING_PAYMENT / is_locked: true');
    }

    // Verify CHECKOUT_INIT audit log was created
    const logsSnap = await db.collection('audit_logs').where('session_id', '==', validSessionId).get();
    const logDoc = logsSnap.docs.find((d) => d.data().event_type === 'CHECKOUT_INIT');
    if (!logDoc) throw new Error('CHECKOUT_INIT audit log was not found');
    console.log('✅ Test 10 PASSED: Cart frozen in PENDING_PAYMENT, prices locked, and audit log recorded.');

    // 11. BR-03 Immutability on Frozen Session
    console.log('[TEST] Test 11: BR-03 Cart Immutability on frozen PENDING_PAYMENT session');
    const res11a = await httpRequest({
      port,
      method: 'POST',
      path: `/api/v1/sessions/${validSessionId}/items`,
      headers: { Authorization: `Bearer ${customerUid}` },
      body: { barcode: barcodeSpices, quantity: 1 },
    });
    if (res11a.status !== 400 || res11a.body.error?.code !== 'CART_IMMUTABLE') {
      throw new Error(`Expected 400 CART_IMMUTABLE for addItemToCart, got: ${JSON.stringify(res11a.body)}`);
    }

    const res11b = await httpRequest({
      port,
      method: 'PATCH',
      path: `/api/v1/sessions/${validSessionId}/items/${barcodeSpices}`,
      headers: { Authorization: `Bearer ${customerUid}` },
      body: { delta: 1 },
    });
    if (res11b.status !== 400 || res11b.body.error?.code !== 'CART_IMMUTABLE') {
      throw new Error(`Expected 400 CART_IMMUTABLE for updateItemQuantity, got: ${JSON.stringify(res11b.body)}`);
    }

    const res11c = await httpRequest({
      port,
      method: 'DELETE',
      path: `/api/v1/sessions/${validSessionId}/items`,
      headers: { Authorization: `Bearer ${customerUid}` },
    });
    if (res11c.status !== 400 || res11c.body.error?.code !== 'CART_IMMUTABLE') {
      throw new Error(`Expected 400 CART_IMMUTABLE for clearCart, got: ${JSON.stringify(res11c.body)}`);
    }
    console.log('✅ Test 11 PASSED: BR-03 Cart Immutability strictly protects frozen session against all cart edits.');

    // 12. Idempotent re-validation
    console.log('[TEST] Test 12: Idempotent re-validation of PENDING_PAYMENT session');
    const res12 = await httpRequest({
      port,
      method: 'POST',
      path: '/api/v1/checkout/validate',
      headers: { Authorization: `Bearer ${customerUid}` },
      body: { session_id: validSessionId },
    });
    if (res12.status !== 200 || !res12.body.success) {
      throw new Error(`Expected 200 for idempotent re-validation, got: ${JSON.stringify(res12.body)}`);
    }
    if (res12.body.data.status !== 'PENDING_PAYMENT' || res12.body.data.is_locked !== true) {
      throw new Error('Idempotent re-validation returned invalid status');
    }
    console.log('✅ Test 12 PASSED: Idempotent re-validation returns frozen session contract.');

    console.log('\n================================================================');
    console.log('🎉 ALL SG-028 CART FREEZE & CHECKOUT VALIDATION TESTS PASSED! (12/12)');
    console.log('================================================================\n');
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error('\n❌ TEST RUN FAILED:', err);
  process.exit(1);
});
