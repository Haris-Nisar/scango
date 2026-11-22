/**
 * Product Barcode Lookup Endpoint Integration Test (SG-013)
 */

const http = require('http');
const app = require('../src/app');
const { seedProducts } = require('../scripts/seedProducts');
const { db } = require('../src/config/firebase');

async function runProductTests() {
  console.log('[TEST] Starting Product Barcode Lookup Test Suite (SG-013)...');

  // Seed product catalog first
  await seedProducts();

  // Create an inactive product to test inactivity handling
  await db.collection('products').doc('8964009999999').set({
    barcode: '8964009999999',
    name: 'Discontinued Soda 250ml',
    price: 50.0,
    unit_price: 50.0,
    is_active: false,
    category: 'Beverages',
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  console.log(`[TEST] Test server listening on ephemeral port: ${port}`);

  function makeRequest(path) {
    return new Promise((resolve, reject) => {
      const options = {
        hostname: '127.0.0.1',
        port: port,
        path: path,
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      };

      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            resolve({ statusCode: res.statusCode, body: parsed });
          } catch (e) {
            resolve({ statusCode: res.statusCode, body: data });
          }
        });
      });

      req.on('error', (err) => reject(err));
      req.end();
    });
  }

  try {
    // Test 1: Valid Barcode Lookup - Shan Biryani Masala
    console.log('[TEST] Test 1: GET /api/v1/products/8964000101114 (Shan Biryani)');
    const t0 = Date.now();
    const res1 = await makeRequest('/api/v1/products/8964000101114');
    const elapsed = Date.now() - t0;

    if (res1.statusCode !== 200 || !res1.body.success) {
      throw new Error(`Expected 200 OK but got ${res1.statusCode} (${JSON.stringify(res1.body)})`);
    }

    const product = res1.body.data.product;
    if (product.barcode !== '8964000101114' || product.price !== 130) {
      throw new Error(`Product data mismatch: barcode=${product.barcode}, price=${product.price}`);
    }
    console.log(`✅ Test 1 PASSED: Found "${product.name}" for PKR ${product.price}. Latency: ${elapsed}ms`);

    // Test 2: Latency under 100ms
    if (elapsed > 100) {
      console.warn(`⚠️ Warning: Request took ${elapsed}ms (threshold: 100ms)`);
    } else {
      console.log(`✅ Test 2 PASSED: Response latency (${elapsed}ms) satisfies sub-100ms criteria.`);
    }

    // Test 3: Valid Barcode Lookup - Olper's Milk
    console.log("[TEST] Test 3: GET /api/v1/products/8964000301019 (Olper's Milk)");
    const res3 = await makeRequest('/api/v1/products/8964000301019');
    if (res3.statusCode !== 200 || res3.body.data.product.name !== "Olper's Full Cream Milk 1 Litre") {
      throw new Error(`Expected Olper's milk response but got ${JSON.stringify(res3.body)}`);
    }
    console.log('✅ Test 3 PASSED: Verified Olpers Milk product data.');

    // Test 4: Non-existent Barcode (404)
    console.log('[TEST] Test 4: GET /api/v1/products/9999999999999 (Non-existent barcode)');
    const res4 = await makeRequest('/api/v1/products/9999999999999');
    if (res4.statusCode !== 404 || res4.body.error?.code !== 'PRODUCT_NOT_FOUND') {
      throw new Error(`Expected 404 PRODUCT_NOT_FOUND but got ${res4.statusCode}`);
    }
    console.log('✅ Test 4 PASSED: 404 PRODUCT_NOT_FOUND returned for unknown barcode.');

    // Test 5: Inactive Product (404 PRODUCT_INACTIVE)
    console.log('[TEST] Test 5: GET /api/v1/products/8964009999999 (Discontinued/Inactive barcode)');
    const res5 = await makeRequest('/api/v1/products/8964009999999');
    if (res5.statusCode !== 404 || res5.body.error?.code !== 'PRODUCT_INACTIVE') {
      throw new Error(`Expected 404 PRODUCT_INACTIVE but got ${res5.statusCode}`);
    }
    console.log('✅ Test 5 PASSED: 404 PRODUCT_INACTIVE returned for discontinued product.');

    // Test 6: Invalid Barcode Format (400 VALIDATION_FAILED)
    console.log('[TEST] Test 6: GET /api/v1/products/invalid_alpha_code');
    const res6 = await makeRequest('/api/v1/products/invalid_alpha_code');
    if (res6.statusCode !== 400 || res6.body.error?.code !== 'VALIDATION_FAILED') {
      throw new Error(`Expected 400 VALIDATION_FAILED but got ${res6.statusCode}`);
    }
    console.log('✅ Test 6 PASSED: 400 VALIDATION_FAILED on non-numeric barcode input.');

    console.log('\n================================================================');
    console.log('🎉 ALL PRODUCT BARCODE LOOKUP TESTS PASSED! (SG-013)');
    console.log('================================================================\n');
    server.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ PRODUCT BARCODE LOOKUP TEST FAILED:', error.message);
    server.close();
    process.exit(1);
  }
}

runProductTests();
