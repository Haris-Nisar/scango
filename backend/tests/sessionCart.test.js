/**
 * Automated Test Suite for Session Cart Insertion Endpoint (SG-024)
 * Endpoint: POST /api/v1/sessions/:id/items
 *
 * Verifies:
 * 1. Authentication requirement (401 on missing token)
 * 2. Role enforcement (CUSTOMER role required)
 * 3. Validation failure on invalid/missing barcode or quantity (400)
 * 4. 404 on nonexistent session ID
 * 5. 403 on cross-customer session cart tampering
 * 6. 400 CART_IMMUTABLE on CANCELLED / locked / non-active sessions (BR-03)
 * 7. 404 PRODUCT_NOT_FOUND on unrecognized barcode
 * 8. 400 PRODUCT_INACTIVE on discontinued item
 * 9. 400 INSUFFICIENT_STOCK when quantity exceeds available stock
 * 10. Successful first item addition with authoritative price and 18% GST tax calculation
 * 11. Existing item increment logic (same barcode merges quantity and recalculates totals)
 * 12. Multiple distinct products cart calculation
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
  console.log('🚀 Starting SG-024 Session Cart Item Insertion Endpoint Tests...');
  console.log('================================================================\n');

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  console.log(`[TEST] Test server listening on ephemeral port: ${port}`);

  try {
    // 1. Seed Products in Firestore for deterministic testing
    await db.collection('products').doc('8964000101114').set({
      barcode: '8964000101114',
      name: 'Shan Biryani Masala 50g',
      category: 'Spices & Recipe Mixes',
      price: 130.0,
      unit_price: 130.0,
      tax_rate: 0.18,
      stock_quantity: 20,
      unit: 'pack',
      image_url: 'https://example.com/shan_biryani.png',
      is_active: true,
    });

    await db.collection('products').doc('8964000301019').set({
      barcode: '8964000301019',
      name: "Olper's Full Cream Milk 1L",
      category: 'Dairy & Breakfast',
      price: 290.0,
      unit_price: 290.0,
      tax_rate: 0.18,
      stock_quantity: 10,
      unit: 'tetrapack',
      image_url: 'https://example.com/olpers.png',
      is_active: true,
    });

    await db.collection('products').doc('8964009999999').set({
      barcode: '8964009999999',
      name: 'Discontinued Promo Cola 500ml',
      category: 'Beverages',
      price: 100.0,
      is_active: false,
    });

    // 2. Mock Auth Users
    const customerToken = 'cust_usman_401';
    const otherCustomerToken = 'cust_ayesha_402';
    const cashierToken = 'staff_cashier_01';

    await auth.setCustomUserClaims(cashierToken, { role: 'CASHIER' });
    await auth.setCustomUserClaims(customerToken, { role: 'CUSTOMER' });
    await auth.setCustomUserClaims(otherCustomerToken, { role: 'CUSTOMER' });

    // 3. Seed an active session for Usman
    const sessionId = 'SE-444444-AU';
    await db.collection('shopping_sessions').doc(sessionId).set({
      session_id: sessionId,
      customer_uid: customerToken,
      customer_name: 'Usman Tariq',
      store_id: 'store_isb_f7',
      status: SESSION_STATUS.ACTIVE,
      subtotal: 0.0,
      tax_amount: 0.0,
      total_amount: 0.0,
      currency: 'PKR',
      items: [],
      start_time: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      is_locked: false,
    });

    // TEST 1: Unauthenticated request (no token)
    console.log('[TEST] Test 1: POST /api/v1/sessions/:id/items without token');
    const res1 = await httpRequest({
      port,
      method: 'POST',
      path: `/api/v1/sessions/${sessionId}/items`,
      body: { barcode: '8964000101114', quantity: 1 },
    });
    if (res1.status !== 401) {
      throw new Error(`Expected 401, got ${res1.status}: ${JSON.stringify(res1.body)}`);
    }
    console.log('✅ Test 1 PASSED: 401 returned for unauthenticated request.');

    // TEST 2: Role check (CASHIER trying to call customer endpoint)
    console.log('[TEST] Test 2: Role restriction (CASHIER invoking customer item add)');
    const res2 = await httpRequest({
      port,
      method: 'POST',
      path: `/api/v1/sessions/${sessionId}/items`,
      headers: { Authorization: `Bearer ${cashierToken}` },
      body: { barcode: '8964000101114', quantity: 1 },
    });
    if (res2.status !== 403) {
      throw new Error(`Expected 403, got ${res2.status}: ${JSON.stringify(res2.body)}`);
    }
    console.log('✅ Test 2 PASSED: 403 FORBIDDEN enforced on non-CUSTOMER role.');

    // TEST 3: Validation error (missing barcode)
    console.log('[TEST] Test 3: Missing barcode validation');
    const res3 = await httpRequest({
      port,
      method: 'POST',
      path: `/api/v1/sessions/${sessionId}/items`,
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { quantity: 1 },
    });
    if (res3.status !== 400 || res3.body.error?.code !== 'VALIDATION_FAILED') {
      throw new Error(`Expected 400 VALIDATION_FAILED, got: ${JSON.stringify(res3.body)}`);
    }
    console.log('✅ Test 3 PASSED: 400 on missing barcode.');

    // TEST 4: Validation error (invalid quantity <= 0)
    console.log('[TEST] Test 4: Invalid quantity validation (0 or negative)');
    const res4 = await httpRequest({
      port,
      method: 'POST',
      path: `/api/v1/sessions/${sessionId}/items`,
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { barcode: '8964000101114', quantity: 0 },
    });
    if (res4.status !== 400 || res4.body.error?.code !== 'VALIDATION_FAILED') {
      throw new Error(`Expected 400 VALIDATION_FAILED, got: ${JSON.stringify(res4.body)}`);
    }
    console.log('✅ Test 4 PASSED: 400 on invalid non-positive quantity.');

    // TEST 5: Non-existent session ID
    console.log('[TEST] Test 5: Non-existent session ID');
    const res5 = await httpRequest({
      port,
      method: 'POST',
      path: '/api/v1/sessions/SE-999999-AU/items',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { barcode: '8964000101114', quantity: 1 },
    });
    if (res5.status !== 404 || res5.body.error?.code !== 'SESSION_NOT_FOUND') {
      throw new Error(`Expected 404 SESSION_NOT_FOUND, got: ${JSON.stringify(res5.body)}`);
    }
    console.log('✅ Test 5 PASSED: 404 on nonexistent session.');

    // TEST 6: Cross-customer isolation (Customer Ayesha tampering with Usman's cart)
    console.log('[TEST] Test 6: Cross-customer session ownership isolation');
    const res6 = await httpRequest({
      port,
      method: 'POST',
      path: `/api/v1/sessions/${sessionId}/items`,
      headers: { Authorization: `Bearer ${otherCustomerToken}` },
      body: { barcode: '8964000101114', quantity: 1 },
    });
    if (res6.status !== 403 || res6.body.error?.code !== 'FORBIDDEN') {
      throw new Error(`Expected 403 FORBIDDEN, got: ${JSON.stringify(res6.body)}`);
    }
    console.log('✅ Test 6 PASSED: 403 FORBIDDEN on cross-customer cart insertion.');

    // TEST 7: Product Not Found in catalog
    console.log('[TEST] Test 7: Barcode not found in catalog');
    const res7 = await httpRequest({
      port,
      method: 'POST',
      path: `/api/v1/sessions/${sessionId}/items`,
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { barcode: '1111111111111', quantity: 1 },
    });
    if (res7.status !== 404 || res7.body.error?.code !== 'PRODUCT_NOT_FOUND') {
      throw new Error(`Expected 404 PRODUCT_NOT_FOUND, got: ${JSON.stringify(res7.body)}`);
    }
    console.log('✅ Test 7 PASSED: 404 PRODUCT_NOT_FOUND on unregistered barcode.');

    // TEST 8: Inactive / discontinued product
    console.log('[TEST] Test 8: Inactive or discontinued product');
    const res8 = await httpRequest({
      port,
      method: 'POST',
      path: `/api/v1/sessions/${sessionId}/items`,
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { barcode: '8964009999999', quantity: 1 },
    });
    if (res8.status !== 400 || res8.body.error?.code !== 'PRODUCT_INACTIVE') {
      throw new Error(`Expected 400 PRODUCT_INACTIVE, got: ${JSON.stringify(res8.body)}`);
    }
    console.log('✅ Test 8 PASSED: 400 PRODUCT_INACTIVE on discontinued item.');

    // TEST 9: Insufficient stock
    console.log('[TEST] Test 9: Quantity exceeding available stock');
    const res9 = await httpRequest({
      port,
      method: 'POST',
      path: `/api/v1/sessions/${sessionId}/items`,
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { barcode: '8964000101114', quantity: 500 }, // Stock is 20
    });
    if (res9.status !== 400 || res9.body.error?.code !== 'INSUFFICIENT_STOCK') {
      throw new Error(`Expected 400 INSUFFICIENT_STOCK, got: ${JSON.stringify(res9.body)}`);
    }
    console.log('✅ Test 9 PASSED: 400 INSUFFICIENT_STOCK when quantity exceeds inventory.');

    // TEST 10: Successful first item addition
    const catalogPath = '/api/v1/products/8964000101114';
    const productRef = db.collection('products').doc('8964000101114');
    await productRef.update({ price: 129.75 });
    const firstScan = await httpRequest({ port, method: 'GET', path: catalogPath });
    const scanned = firstScan.body.data.product;
    if (scanned.price !== 129.75) throw new Error('Scan must preserve fractional prices');
    await productRef.update({ price: 130 });
    const stale = await httpRequest({
      port, method: 'POST', path: `/api/v1/sessions/${sessionId}/items`,
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { barcode: scanned.barcode, expected_unit_price: scanned.price },
    });
    if (stale.status !== 409 || stale.body.error?.code !== 'PRODUCT_PRICE_CHANGED') {
      throw new Error('An outdated scanned price must be rejected');
    }
    const rescan = await httpRequest({ port, method: 'GET', path: catalogPath });
    const reviewed = rescan.body.data.product;
    console.log('[TEST] Test 10: Add Shan Biryani Masala (130 PKR, 18% GST, Qty: 1)');
    const res10 = await httpRequest({
      port,
      method: 'POST',
      path: `/api/v1/sessions/${sessionId}/items`,
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { barcode: reviewed.barcode, expected_unit_price: reviewed.price, quantity: 1, notes: 'Fragile packet' },
    });
    if (res10.status !== 200 || res10.body.success !== true) {
      throw new Error(`Expected 200 OK, got: ${JSON.stringify(res10.body)}`);
    }

    const d10 = res10.body.data;
    if (d10.added_item.unit_price !== reviewed.price || d10.added_item.name !== reviewed.name ||
        d10.added_item.barcode !== reviewed.barcode) throw new Error('Cart item differs from the reviewed product');
    if (d10.items_count !== 1) throw new Error(`Expected items_count 1, got ${d10.items_count}`);
    if (d10.subtotal !== 110.17 || d10.tax_amount !== 19.83 || d10.total_amount !== 130) {
      throw new Error('Expected net 110.17, included tax 19.83, gross 130');
    }
    if (d10.added_item.barcode !== '8964000101114') throw new Error(`Wrong barcode in added_item`);
    if (d10.added_item.notes !== 'Fragile packet') throw new Error(`Notes not stored in added_item`);
    console.log('✅ Test 10 PASSED: First item added with authoritative subtotal and tax math.');

    // TEST 11: Increment existing item (adding 2 more Shan Biryani Masala -> Total Qty 3)
    console.log('[TEST] Test 11: Add same barcode again (Quantity: +2, Total: 3)');
    const res11 = await httpRequest({
      port,
      method: 'POST',
      path: `/api/v1/sessions/${sessionId}/items`,
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { barcode: '8964000101114', quantity: 2 },
    });
    if (res11.status !== 200) {
      throw new Error(`Expected 200 OK, got: ${JSON.stringify(res11.body)}`);
    }

    const d11 = res11.body.data;
    if (d11.items_count !== 3) throw new Error(`Expected items_count 3, got ${d11.items_count}`);
    if (d11.subtotal !== 330.51 || d11.tax_amount !== 59.49 || d11.total_amount !== 390) {
      throw new Error('Expected net 330.51, included tax 59.49, gross 390');
    }
    if (d11.items.length !== 1) throw new Error(`Items array should have 1 distinct barcode item, got ${d11.items.length}`);
    if (d11.items[0].quantity !== 3) throw new Error(`Item quantity should be 3, got ${d11.items[0].quantity}`);
    console.log('✅ Test 11 PASSED: Repeated barcode merged quantity and updated totals correctly.');

    // TEST 12: Add second distinct product (Olper\'s Milk: 290 PKR x 2)
    console.log('[TEST] Test 12: Add distinct product (Olper\'s Milk: 290 PKR, Qty: 2)');
    const res12 = await httpRequest({
      port,
      method: 'POST',
      path: `/api/v1/sessions/${sessionId}/items`,
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { barcode: '8964000301019', quantity: 2 },
    });
    if (res12.status !== 200) {
      throw new Error(`Expected 200 OK, got: ${JSON.stringify(res12.body)}`);
    }

    const d12 = res12.body.data;
    if (d12.items_count !== 5) throw new Error(`Expected items_count 5, got ${d12.items_count}`);
    if (d12.subtotal !== 822.04 || d12.tax_amount !== 147.96 || d12.total_amount !== 970) {
      throw new Error('Expected net 822.04, included tax 147.96, gross 970');
    }
    if (d12.items.length !== 2) throw new Error(`Expected 2 distinct products in items array, got ${d12.items.length}`);
    console.log('✅ Test 12 PASSED: Multi-item cart totals computed authoritatively.');

    // TEST 13: Cart Immutability on CANCELLED / Non-Active Session (BR-03)
    console.log('[TEST] Test 13: Cart Immutability guard (BR-03) on CANCELLED session');
    const cancelledSessionId = 'SE-555555-AU';
    await db.collection('shopping_sessions').doc(cancelledSessionId).set({
      session_id: cancelledSessionId,
      customer_uid: 'cust_usman_401',
      status: SESSION_STATUS.CANCELLED,
      is_locked: true,
      items: [],
      subtotal: 0,
      tax_amount: 0,
      total_amount: 0,
    });

    const res13 = await httpRequest({
      port,
      method: 'POST',
      path: `/api/v1/sessions/${cancelledSessionId}/items`,
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { barcode: '8964000101114', quantity: 1 },
    });
    if (res13.status !== 400 || res13.body.error?.code !== 'CART_IMMUTABLE') {
      throw new Error(`Expected 400 CART_IMMUTABLE, got: ${JSON.stringify(res13.body)}`);
    }
    console.log('✅ Test 13 PASSED: 400 CART_IMMUTABLE strictly enforced on non-ACTIVE session.');

    console.log('\n================================================================');
    console.log('🎉 ALL SG-024 CART ITEM INSERTION TESTS PASSED! (13/13)');
    console.log('================================================================\n');
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error('\n❌ TEST RUN FAILED:', err);
  process.exit(1);
});
