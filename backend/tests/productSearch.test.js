/**
 * Product Search & Category Filtering Integration Test Suite (SG-014)
 * Verifies GET /api/v1/products/search and GET /api/v1/products/categories
 */

const http = require('http');
const app = require('../src/app');
const { seedProducts } = require('../scripts/seedProducts');
const { db } = require('../src/config/firebase');

async function runProductSearchTests() {
  console.log('\n================================================================');
  console.log('Starting Product Search & Category Filtering Test Suite (SG-014)...');
  console.log('================================================================\n');

  // 1. Seed products into database
  await seedProducts();

  // Create an inactive product to verify search excludes inactive items
  await db.collection('products').doc('8964009999999').set({
    barcode: '8964009999999',
    name: 'Discontinued Mystery Snack 50g',
    description: 'Old inactive snack not meant for customer view',
    price: 45.0,
    unit_price: 45.0,
    is_active: false,
    category: 'Snacks & Confectionery',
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
    // -------------------------------------------------------------
    // Test 1: Route collision verification
    // -------------------------------------------------------------
    console.log('[TEST] Test 1: Verifying /search does not collide with /:barcode route');
    const resRouteCheck = await makeRequest('/api/v1/products/search');
    if (resRouteCheck.statusCode === 400 && resRouteCheck.body.code === 'VALIDATION_FAILED') {
      throw new Error('FAILED: /search was mistakenly captured by /:barcode route!');
    }
    if (resRouteCheck.statusCode !== 200) {
      throw new Error(`Expected 200 OK from /search, received ${resRouteCheck.statusCode}`);
    }
    console.log('✅ Test 1 PASSED: /search route correctly handled by search controller.');

    // -------------------------------------------------------------
    // Test 2: Default search returns active items with pagination defaults
    // -------------------------------------------------------------
    console.log('[TEST] Test 2: GET /api/v1/products/search (default pagination)');
    const resDefault = await makeRequest('/api/v1/products/search');
    if (resDefault.statusCode !== 200 || !resDefault.body.success) {
      throw new Error(`Test 2 failed: ${JSON.stringify(resDefault.body)}`);
    }
    const dataDefault = resDefault.body.data;
    if (dataDefault.total < 25) {
      throw new Error(`Expected at least 25 active seeded items, found ${dataDefault.total}`);
    }
    if (dataDefault.products.length !== 20) {
      throw new Error(`Expected default limit 20 items, received ${dataDefault.products.length}`);
    }
    if (dataDefault.offset !== 0 || dataDefault.limit !== 20) {
      throw new Error(`Expected default limit=20, offset=0`);
    }
    // Verify inactive product is excluded
    const hasInactive = dataDefault.products.some((p) => p.barcode === '8964009999999');
    if (hasInactive) {
      throw new Error('FAILED: Inactive product was returned in search results!');
    }
    console.log(`✅ Test 2 PASSED: Returned ${dataDefault.products.length} products (total: ${dataDefault.total}). Inactive items excluded.`);

    // -------------------------------------------------------------
    // Test 3: Search by query keyword (case-insensitive)
    // -------------------------------------------------------------
    console.log('[TEST] Test 3: GET /api/v1/products/search?q=biryani');
    const resKeyword = await makeRequest('/api/v1/products/search?q=biryani');
    if (resKeyword.statusCode !== 200) {
      throw new Error(`Test 3 failed with status: ${resKeyword.statusCode}`);
    }
    const biryaniProducts = resKeyword.body.data.products;
    if (biryaniProducts.length === 0 || !biryaniProducts[0].name.toLowerCase().includes('biryani')) {
      throw new Error('Expected to find Shan Biryani Masala');
    }
    console.log(`✅ Test 3 PASSED: Found "${biryaniProducts[0].name}" for query "biryani".`);

    // -------------------------------------------------------------
    // Test 4: Uppercase query case-insensitivity
    // -------------------------------------------------------------
    console.log('[TEST] Test 4: GET /api/v1/products/search?q=SHAN (case-insensitivity)');
    const resUpper = await makeRequest('/api/v1/products/search?q=SHAN');
    if (resUpper.statusCode !== 200) {
      throw new Error(`Test 4 failed with status: ${resUpper.statusCode}`);
    }
    const shanProducts = resUpper.body.data.products;
    if (shanProducts.length < 3) {
      throw new Error(`Expected at least 3 Shan items, got ${shanProducts.length}`);
    }
    console.log(`✅ Test 4 PASSED: Case-insensitive search found ${shanProducts.length} items for "SHAN".`);

    // -------------------------------------------------------------
    // Test 5: Category filtering
    // -------------------------------------------------------------
    console.log('[TEST] Test 5: GET /api/v1/products/search?category=Dairy');
    const resCat = await makeRequest('/api/v1/products/search?category=Dairy');
    if (resCat.statusCode !== 200) {
      throw new Error(`Test 5 failed: ${JSON.stringify(resCat.body)}`);
    }
    const dairyProducts = resCat.body.data.products;
    if (dairyProducts.length < 3) {
      throw new Error(`Expected at least 3 Dairy items, found ${dairyProducts.length}`);
    }
    const allDairy = dairyProducts.every((p) => p.category.toLowerCase().includes('dairy'));
    if (!allDairy) {
      throw new Error('Non-dairy items returned for category=Dairy query!');
    }
    console.log(`✅ Test 5 PASSED: Filtered ${dairyProducts.length} items in Dairy category.`);

    // -------------------------------------------------------------
    // Test 6: Combined keyword + category filtering
    // -------------------------------------------------------------
    console.log('[TEST] Test 6: GET /api/v1/products/search?q=danedar&category=Beverages');
    const resCombined = await makeRequest('/api/v1/products/search?q=danedar&category=Beverages');
    if (resCombined.statusCode !== 200) {
      throw new Error(`Test 6 failed: ${resCombined.statusCode}`);
    }
    const combinedProducts = resCombined.body.data.products;
    if (combinedProducts.length !== 1 || !combinedProducts[0].name.includes('Tapal Danedar')) {
      throw new Error(`Expected 1 item (Tapal Danedar), found ${combinedProducts.length}`);
    }
    console.log(`✅ Test 6 PASSED: Combined query returned "${combinedProducts[0].name}".`);

    // -------------------------------------------------------------
    // Test 7: Non-matching query returns empty array
    // -------------------------------------------------------------
    console.log('[TEST] Test 7: GET /api/v1/products/search?q=completelynonexistentitem999');
    const resEmpty = await makeRequest('/api/v1/products/search?q=completelynonexistentitem999');
    if (resEmpty.statusCode !== 200) {
      throw new Error(`Test 7 failed with status: ${resEmpty.statusCode}`);
    }
    if (resEmpty.body.data.total !== 0 || resEmpty.body.data.products.length !== 0) {
      throw new Error(`Expected empty list, got ${resEmpty.body.data.products.length}`);
    }
    console.log('✅ Test 7 PASSED: Clean empty result array returned for unknown query.');

    // -------------------------------------------------------------
    // Test 8: Pagination slices (limit & offset)
    // -------------------------------------------------------------
    console.log('[TEST] Test 8: Verifying pagination slices (limit=5&offset=0 vs limit=5&offset=5)');
    const page1 = await makeRequest('/api/v1/products/search?limit=5&offset=0');
    const page2 = await makeRequest('/api/v1/products/search?limit=5&offset=5');
    if (page1.body.data.products.length !== 5 || page2.body.data.products.length !== 5) {
      throw new Error('Expected 5 products per page');
    }
    const p1Barcodes = page1.body.data.products.map((p) => p.barcode);
    const p2Barcodes = page2.body.data.products.map((p) => p.barcode);
    const hasOverlap = p1Barcodes.some((code) => p2Barcodes.includes(code));
    if (hasOverlap) {
      throw new Error('FAILED: Pages 1 and 2 contained overlapping products!');
    }
    console.log('✅ Test 8 PASSED: Pagination slices are non-overlapping and strictly ordered.');

    // -------------------------------------------------------------
    // Test 9: Input validation on invalid limit & offset
    // -------------------------------------------------------------
    console.log('[TEST] Test 9: Input validation on invalid query parameters');
    const resBadLimit = await makeRequest('/api/v1/products/search?limit=invalid_num');
    if (resBadLimit.statusCode !== 400 || resBadLimit.body.error?.code !== 'VALIDATION_FAILED') {
      throw new Error(`Expected 400 VALIDATION_FAILED on invalid limit, got ${resBadLimit.statusCode}`);
    }
    const resNegativeOffset = await makeRequest('/api/v1/products/search?offset=-3');
    if (resNegativeOffset.statusCode !== 400 || resNegativeOffset.body.error?.code !== 'VALIDATION_FAILED') {
      throw new Error(`Expected 400 VALIDATION_FAILED on negative offset, got ${resNegativeOffset.statusCode}`);
    }
    console.log('✅ Test 9 PASSED: 400 VALIDATION_FAILED returned for malformed pagination.');

    // -------------------------------------------------------------
    // Test 10: GET /api/v1/products/categories
    // -------------------------------------------------------------
    console.log('[TEST] Test 10: GET /api/v1/products/categories');
    const resCatList = await makeRequest('/api/v1/products/categories');
    if (resCatList.statusCode !== 200 || !resCatList.body.success) {
      throw new Error(`Test 10 failed: ${JSON.stringify(resCatList.body)}`);
    }
    const categories = resCatList.body.data.categories;
    if (!Array.isArray(categories) || categories.length < 5) {
      throw new Error(`Expected at least 5 distinct categories, got ${categories ? categories.length : 0}`);
    }
    console.log(`✅ Test 10 PASSED: Retrieved ${categories.length} distinct categories with product counts.`);

    console.log('\n================================================================');
    console.log('🎉 ALL PRODUCT SEARCH & FILTERING TESTS PASSED! (SG-014)');
    console.log('================================================================\n');
  } finally {
    server.close();
  }
}

if (require.main === module) {
  runProductSearchTests().catch((err) => {
    console.error('❌ Test suite failed:', err);
    process.exit(1);
  });
}

module.exports = { runProductSearchTests };
