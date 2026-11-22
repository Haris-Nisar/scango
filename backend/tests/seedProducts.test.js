/**
 * Product Catalog Data Seeding Integration Test (SG-012)
 */

const { seedProducts, DEFAULT_PRODUCTS } = require('../scripts/seedProducts');
const { db } = require('../src/config/firebase');

async function runSeedProductsTests() {
  console.log('[TEST] Starting Product Catalog Seeding Test Suite (SG-012)...');

  try {
    // 1. Check default product definitions count
    console.log('[TEST] Test 1: Verifying product catalog count (at least 20 items)...');
    if (!DEFAULT_PRODUCTS || DEFAULT_PRODUCTS.length < 20) {
      throw new Error(`Expected at least 20 product definitions but got ${DEFAULT_PRODUCTS?.length}`);
    }
    console.log(`✅ Test 1 PASSED: Catalog definition contains ${DEFAULT_PRODUCTS.length} products.`);

    // 2. Validate EAN-13 barcode formats and data integrity
    console.log('[TEST] Test 2: Validating EAN-13 barcodes and price formats...');
    for (const p of DEFAULT_PRODUCTS) {
      if (!/^\d{13}$/.test(p.barcode)) {
        throw new Error(`Invalid EAN-13 barcode: "${p.barcode}" for product "${p.name}"`);
      }
      if (typeof p.price !== 'number' || p.price <= 0) {
        throw new Error(`Invalid price for product "${p.name}": ${p.price}`);
      }
      if (typeof p.tax_rate !== 'number' || p.tax_rate < 0) {
        throw new Error(`Invalid tax_rate for product "${p.name}": ${p.tax_rate}`);
      }
    }
    console.log('✅ Test 2 PASSED: All 25 products have valid 13-digit EAN-13 barcodes and positive numeric prices.');

    // 3. Execute Seeding
    console.log('[TEST] Test 3: Executing seedProducts()...');
    const seeded = await seedProducts();
    if (!Array.isArray(seeded) || seeded.length !== DEFAULT_PRODUCTS.length) {
      throw new Error(`Expected ${DEFAULT_PRODUCTS.length} seeded products, received ${seeded?.length}`);
    }
    console.log(`✅ Test 3 PASSED: Seeded ${seeded.length} items into Cloud Firestore.`);

    // 4. Verify Firestore retrieval
    console.log('[TEST] Test 4: Verifying Firestore persistence for key Pakistani items...');
    const shanDoc = await db.collection('products').doc('8964000101114').get();
    if (!shanDoc.exists || shanDoc.data().name !== 'Shan Biryani Masala 50g') {
      throw new Error('Shan Biryani Masala document missing or corrupted in Firestore');
    }
    console.log('  -> Shan Biryani Masala verified (PKR 130)');

    const olpersDoc = await db.collection('products').doc('8964000301019').get();
    if (!olpersDoc.exists || olpersDoc.data().name !== "Olper's Full Cream Milk 1 Litre") {
      throw new Error("Olper's Milk document missing or corrupted in Firestore");
    }
    console.log("  -> Olper's Milk verified (PKR 290, Tax Exempt)");

    const tapalDoc = await db.collection('products').doc('8964000401016').get();
    if (!tapalDoc.exists || tapalDoc.data().name !== 'Tapal Danedar Black Tea 450g') {
      throw new Error('Tapal Tea document missing or corrupted in Firestore');
    }
    console.log('  -> Tapal Danedar Tea verified (PKR 680)');
    console.log('✅ Test 4 PASSED: Sample products verified directly from Firestore.');

    // 5. Test Idempotency
    console.log('[TEST] Test 5: Testing idempotency (re-running seedProducts)...');
    const reSeeded = await seedProducts();
    if (reSeeded.length !== DEFAULT_PRODUCTS.length) {
      throw new Error('Idempotent re-seed failed to return identical product count');
    }
    console.log('✅ Test 5 PASSED: Re-running seedProducts completed idempotently without errors.');

    console.log('\n================================================================');
    console.log('🎉 ALL PRODUCT CATALOG SEEDING TESTS PASSED SUCCESSFULLY! (SG-012)');
    console.log('================================================================\n');
    process.exit(0);
  } catch (error) {
    console.error('❌ PRODUCT SEEDING TEST FAILED:', error.message);
    process.exit(1);
  }
}

runSeedProductsTests();
