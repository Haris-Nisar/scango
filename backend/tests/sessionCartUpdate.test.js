/**
 * Automated Test Suite for Cart Quantity Modification & Item Removal (SG-025)
 * Endpoints:
 * - PATCH /api/v1/sessions/:id/items/:barcode
 * - DELETE /api/v1/sessions/:id/items/:barcode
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
  console.log('🚀 Starting SG-025 Cart Quantity Modification & Removal Tests...');
  console.log('================================================================\n');

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  console.log(`[TEST] Test server listening on ephemeral port: ${port}`);

  try {
    // 1. Seed Products in Firestore
    await db.collection('products').doc('8964000101114').set({
      barcode: '8964000101114',
      name: 'Shan Biryani Masala 50g',
      category: 'Spices & Recipe Mixes',
      price: 130.0,
      unit_price: 130.0,
      tax_rate: 0.18,
      stock_quantity: 15,
      unit: 'pack',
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
      is_active: true,
    });

    // 2. Setup Mock Auth
    const customerToken = 'cust_hassan_501';
    const otherCustomerToken = 'cust_zainab_502';
    const cashierToken = 'staff_cashier_501';

    await auth.setCustomUserClaims(cashierToken, { role: 'CASHIER' });
    await auth.setCustomUserClaims(customerToken, { role: 'CUSTOMER' });
    await auth.setCustomUserClaims(otherCustomerToken, { role: 'CUSTOMER' });

    // 3. Seed Session with initial items (2 Shan Biryani + 1 Olper's Milk)
    // 2 x 130 = 260; 1 x 290 = 290; subtotal = 550; tax = 550 * 0.18 = 99.00; total = 649.00
    const sessionId = 'SE-666666-AU';
    await db.collection('shopping_sessions').doc(sessionId).set({
      session_id: sessionId,
      customer_uid: customerToken,
      customer_name: 'Hassan Ali',
      store_id: 'store_isb_f7',
      status: SESSION_STATUS.ACTIVE,
      subtotal: 550.0,
      tax_amount: 99.0,
      total_amount: 649.0,
      currency: 'PKR',
      items: [
        {
          barcode: '8964000101114',
          name: 'Shan Biryani Masala 50g',
          category: 'Spices & Recipe Mixes',
          unit_price: 130.0,
          quantity: 2,
          unit: 'pack',
          tax_rate: 0.18,
          notes: '',
          line_total: 260.0,
        },
        {
          barcode: '8964000301019',
          name: "Olper's Full Cream Milk 1L",
          category: 'Dairy & Breakfast',
          unit_price: 290.0,
          quantity: 1,
          unit: 'tetrapack',
          tax_rate: 0.18,
          notes: '',
          line_total: 290.0,
        },
      ],
      start_time: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      is_locked: false,
    });

    // TEST 1: Unauthenticated request (401)
    console.log('[TEST] Test 1: PATCH /api/v1/sessions/:id/items/:barcode without token');
    const res1 = await httpRequest({
      port,
      method: 'PATCH',
      path: `/api/v1/sessions/${sessionId}/items/8964000101114`,
      body: { delta: 1 },
    });
    if (res1.status !== 401) {
      throw new Error(`Expected 401, got ${res1.status}: ${JSON.stringify(res1.body)}`);
    }
    console.log('✅ Test 1 PASSED: 401 returned for unauthenticated request.');

    // TEST 2: Role check (CASHIER role rejected)
    console.log('[TEST] Test 2: Role restriction (CASHIER modifying customer cart)');
    const res2 = await httpRequest({
      port,
      method: 'PATCH',
      path: `/api/v1/sessions/${sessionId}/items/8964000101114`,
      headers: { Authorization: `Bearer ${cashierToken}` },
      body: { delta: 1 },
    });
    if (res2.status !== 403) {
      throw new Error(`Expected 403, got ${res2.status}: ${JSON.stringify(res2.body)}`);
    }
    console.log('✅ Test 2 PASSED: 403 FORBIDDEN on non-CUSTOMER role.');

    // TEST 3: Cross-customer tampering
    console.log('[TEST] Test 3: Cross-customer session isolation');
    const res3 = await httpRequest({
      port,
      method: 'PATCH',
      path: `/api/v1/sessions/${sessionId}/items/8964000101114`,
      headers: { Authorization: `Bearer ${otherCustomerToken}` },
      body: { delta: 1 },
    });
    if (res3.status !== 403 || res3.body.error?.code !== 'FORBIDDEN') {
      throw new Error(`Expected 403 FORBIDDEN, got: ${JSON.stringify(res3.body)}`);
    }
    console.log('✅ Test 3 PASSED: 403 FORBIDDEN on cross-customer tampering.');

    // TEST 4: Item not in cart (404)
    console.log('[TEST] Test 4: Modifying item not in cart');
    const res4 = await httpRequest({
      port,
      method: 'PATCH',
      path: `/api/v1/sessions/${sessionId}/items/9999999999999`,
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { delta: 1 },
    });
    if (res4.status !== 404 || res4.body.error?.code !== 'ITEM_NOT_IN_CART') {
      throw new Error(`Expected 404 ITEM_NOT_IN_CART, got: ${JSON.stringify(res4.body)}`);
    }
    console.log('✅ Test 4 PASSED: 404 ITEM_NOT_IN_CART for barcode not in session.');

    // TEST 5: Validation failure (missing quantity and delta)
    console.log('[TEST] Test 5: Missing both quantity and delta');
    const res5 = await httpRequest({
      port,
      method: 'PATCH',
      path: `/api/v1/sessions/${sessionId}/items/8964000101114`,
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { notes: 'Just a note' },
    });
    if (res5.status !== 400 || res5.body.error?.code !== 'VALIDATION_FAILED') {
      throw new Error(`Expected 400 VALIDATION_FAILED, got: ${JSON.stringify(res5.body)}`);
    }
    console.log('✅ Test 5 PASSED: 400 VALIDATION_FAILED when neither quantity nor delta supplied.');

    // TEST 6: Stock limit check (requested quantity > available stock 15)
    console.log('[TEST] Test 6: Setting quantity exceeding inventory stock (50 > 15)');
    const res6 = await httpRequest({
      port,
      method: 'PATCH',
      path: `/api/v1/sessions/${sessionId}/items/8964000101114`,
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { quantity: 50 },
    });
    if (res6.status !== 400 || res6.body.error?.code !== 'INSUFFICIENT_STOCK') {
      throw new Error(`Expected 400 INSUFFICIENT_STOCK, got: ${JSON.stringify(res6.body)}`);
    }
    console.log('✅ Test 6 PASSED: 400 INSUFFICIENT_STOCK when quantity exceeds inventory.');

    // TEST 7: Increment quantity via delta (+1 Shan Biryani: from 2 to 3)
    console.log('[TEST] Test 7: Increment quantity with delta: +1 (2 -> 3)');
    const res7 = await httpRequest({
      port,
      method: 'PATCH',
      path: `/api/v1/sessions/${sessionId}/items/8964000101114`,
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { delta: 1 },
    });
    if (res7.status !== 200 || res7.body.success !== true) {
      throw new Error(`Expected 200 OK, got: ${JSON.stringify(res7.body)}`);
    }
    const d7 = res7.body.data;
    // 3 Shan Biryani (390) + 1 Olpers Milk (290) = Subtotal 680; Tax = 680 * 0.18 = 122.40; Total = 802.40
    if (d7.items_count !== 4) throw new Error(`Expected items_count 4, got ${d7.items_count}`);
    if (d7.subtotal !== 680.0) throw new Error(`Expected subtotal 680.00, got ${d7.subtotal}`);
    if (d7.tax_amount !== 122.4) throw new Error(`Expected tax_amount 122.40, got ${d7.tax_amount}`);
    if (d7.total_amount !== 802.4) throw new Error(`Expected total_amount 802.40, got ${d7.total_amount}`);
    if (d7.action !== 'UPDATED') throw new Error(`Expected action 'UPDATED', got ${d7.action}`);
    if (d7.item.quantity !== 3) throw new Error(`Expected item.quantity 3, got ${d7.item.quantity}`);
    console.log('✅ Test 7 PASSED: Quantity incremented via delta (+1) and totals updated.');

    // TEST 8: Decrement quantity via delta (-1 Shan Biryani: from 3 to 2)
    console.log('[TEST] Test 8: Decrement quantity with delta: -1 (3 -> 2)');
    const res8 = await httpRequest({
      port,
      method: 'PATCH',
      path: `/api/v1/sessions/${sessionId}/items/8964000101114`,
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { delta: -1 },
    });
    if (res8.status !== 200) {
      throw new Error(`Expected 200 OK, got: ${JSON.stringify(res8.body)}`);
    }
    const d8 = res8.body.data;
    // 2 Shan Biryani (260) + 1 Olpers (290) = Subtotal 550; Tax = 99.00; Total = 649.00
    if (d8.items_count !== 3) throw new Error(`Expected items_count 3, got ${d8.items_count}`);
    if (d8.subtotal !== 550.0) throw new Error(`Expected subtotal 550.00, got ${d8.subtotal}`);
    if (d8.tax_amount !== 99.0) throw new Error(`Expected tax_amount 99.00, got ${d8.tax_amount}`);
    if (d8.total_amount !== 649.0) throw new Error(`Expected total_amount 649.00, got ${d8.total_amount}`);
    console.log('✅ Test 8 PASSED: Quantity decremented via delta (-1) and totals updated.');

    // TEST 9: Absolute quantity set (Olpers Milk: from 1 to 3)
    console.log('[TEST] Test 9: Set absolute quantity (Olpers Milk: 1 -> 3)');
    const res9 = await httpRequest({
      port,
      method: 'PATCH',
      path: `/api/v1/sessions/${sessionId}/items/8964000301019`,
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { quantity: 3 },
    });
    if (res9.status !== 200) {
      throw new Error(`Expected 200 OK, got: ${JSON.stringify(res9.body)}`);
    }
    const d9 = res9.body.data;
    // 2 Shan Biryani (260) + 3 Olpers Milk (870) = Subtotal 1130; Tax = 1130 * 0.18 = 203.40; Total = 1333.40
    if (d9.items_count !== 5) throw new Error(`Expected items_count 5, got ${d9.items_count}`);
    if (d9.subtotal !== 1130.0) throw new Error(`Expected subtotal 1130.00, got ${d9.subtotal}`);
    if (d9.tax_amount !== 203.4) throw new Error(`Expected tax_amount 203.40, got ${d9.tax_amount}`);
    if (d9.total_amount !== 1333.4) throw new Error(`Expected total_amount 1333.40, got ${d9.total_amount}`);
    console.log('✅ Test 9 PASSED: Absolute quantity update recalculates line total and totals.');

    // TEST 10: Remove item via quantity: 0 (Remove Shan Biryani)
    console.log('[TEST] Test 10: Remove item via quantity: 0');
    const res10 = await httpRequest({
      port,
      method: 'PATCH',
      path: `/api/v1/sessions/${sessionId}/items/8964000101114`,
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { quantity: 0 },
    });
    if (res10.status !== 200) {
      throw new Error(`Expected 200 OK, got: ${JSON.stringify(res10.body)}`);
    }
    const d10 = res10.body.data;
    if (d10.action !== 'REMOVED') throw new Error(`Expected action 'REMOVED', got ${d10.action}`);
    if (d10.items.length !== 1) throw new Error(`Expected 1 item remaining in cart, got ${d10.items.length}`);
    if (d10.items[0].barcode !== '8964000301019') throw new Error(`Remaining item should be Olper's Milk`);
    // Only 3 Olpers Milk remaining (870); Tax = 870 * 0.18 = 156.60; Total = 1026.60
    if (d10.items_count !== 3) throw new Error(`Expected items_count 3, got ${d10.items_count}`);
    if (d10.subtotal !== 870.0) throw new Error(`Expected subtotal 870.00, got ${d10.subtotal}`);
    if (d10.tax_amount !== 156.6) throw new Error(`Expected tax_amount 156.60, got ${d10.tax_amount}`);
    if (d10.total_amount !== 1026.6) throw new Error(`Expected total_amount 1026.60, got ${d10.total_amount}`);
    console.log('✅ Test 10 PASSED: Item removed via quantity: 0 and remaining cart totals recomputed.');

    // TEST 11: Convenience DELETE route (DELETE /api/v1/sessions/:id/items/:barcode)
    console.log('[TEST] Test 11: Convenience DELETE endpoint (removes Olper\'s Milk)');
    const res11 = await httpRequest({
      port,
      method: 'DELETE',
      path: `/api/v1/sessions/${sessionId}/items/8964000301019`,
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    if (res11.status !== 200) {
      throw new Error(`Expected 200 OK, got ${res11.status}: ${JSON.stringify(res11.body)}`);
    }
    const d11 = res11.body.data;
    if (d11.action !== 'REMOVED') throw new Error(`Expected action 'REMOVED'`);
    if (d11.items.length !== 0) throw new Error(`Cart should now be empty, got ${d11.items.length}`);
    if (d11.items_count !== 0) throw new Error(`items_count should be 0`);
    if (d11.subtotal !== 0.0) throw new Error(`subtotal should be 0.00`);
    if (d11.tax_amount !== 0.0) throw new Error(`tax_amount should be 0.00`);
    if (d11.total_amount !== 0.0) throw new Error(`total_amount should be 0.00`);
    console.log('✅ Test 11 PASSED: Convenience DELETE route emptied cart and zeroed totals.');

    // TEST 12: Cart Immutability on CANCELLED session (BR-03)
    console.log('[TEST] Test 12: Cart Immutability on CANCELLED session (BR-03)');
    const cancelledSessionId = 'SE-777777-AU';
    await db.collection('shopping_sessions').doc(cancelledSessionId).set({
      session_id: cancelledSessionId,
      customer_uid: customerToken,
      status: SESSION_STATUS.CANCELLED,
      is_locked: true,
      items: [
        {
          barcode: '8964000101114',
          name: 'Shan Biryani Masala 50g',
          unit_price: 130.0,
          quantity: 1,
          line_total: 130.0,
        },
      ],
      subtotal: 130.0,
      tax_amount: 23.4,
      total_amount: 153.4,
    });

    const res12 = await httpRequest({
      port,
      method: 'PATCH',
      path: `/api/v1/sessions/${cancelledSessionId}/items/8964000101114`,
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { delta: 1 },
    });
    if (res12.status !== 400 || res12.body.error?.code !== 'CART_IMMUTABLE') {
      throw new Error(`Expected 400 CART_IMMUTABLE, got: ${JSON.stringify(res12.body)}`);
    }
    console.log('✅ Test 12 PASSED: 400 CART_IMMUTABLE strictly enforced on non-ACTIVE session.');

    // TEST 13: Clear Entire Cart via DELETE /api/v1/sessions/:id/items (SG-027)
    console.log('[TEST] Test 13: Clear Entire Cart via DELETE /api/v1/sessions/:id/items (SG-027)');
    const clearSessionId = 'SE-888888-AU';
    await db.collection('shopping_sessions').doc(clearSessionId).set({
      session_id: clearSessionId,
      customer_uid: customerToken,
      status: SESSION_STATUS.ACTIVE,
      is_locked: false,
      items: [
        {
          barcode: '8964000101114',
          name: 'Shan Biryani Masala 50g',
          unit_price: 130.0,
          quantity: 2,
          line_total: 260.0,
        },
        {
          barcode: '8964000301019',
          name: "Olper's Full Cream Milk 1L",
          unit_price: 290.0,
          quantity: 1,
          line_total: 290.0,
        },
      ],
      subtotal: 550.0,
      tax_amount: 99.0,
      total_amount: 649.0,
    });

    const res13 = await httpRequest({
      port,
      method: 'DELETE',
      path: `/api/v1/sessions/${clearSessionId}/items`,
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    if (res13.status !== 200 || !res13.body.success) {
      throw new Error(`Expected 200 for clear cart, got ${res13.status}: ${JSON.stringify(res13.body)}`);
    }
    const d13 = res13.body.data;
    if (d13.items_count !== 0) throw new Error(`Expected items_count 0, got ${d13.items_count}`);
    if (d13.items.length !== 0) throw new Error(`Expected items array length 0`);
    if (d13.subtotal !== 0.0 || d13.total_amount !== 0.0) throw new Error(`Expected subtotal and total 0`);
    console.log('✅ Test 13 PASSED: DELETE /items emptied all items and zeroed totals.');

    console.log('\n================================================================');
    console.log('🎉 ALL SG-025 & SG-027 CART MODIFICATION & CLEAR TESTS PASSED! (13/13)');
    console.log('================================================================\n');
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error('\n❌ TEST RUN FAILED:', err);
  process.exit(1);
});
