/**
 * Demo catalog seeder: 6 products for each of the 9 store categories (54 items).
 *
 * Usage:
 *   node scripts/seedCatalog.js                 add / refresh the demo products
 *   node scripts/seedCatalog.js --remove 8964630882177,8964692816864   also delete those barcodes
 *
 * Prices are in PKR and include tax. Products are keyed by barcode, so re-running only refreshes them.
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { db } = require('../src/config/firebase');
const productService = require('../src/services/product.service');

// [name, unit, price, stock]
const CATALOG = {
  'Spices & Recipe Mixes': { tax: 0.18, items: [
    ['Shan Biryani Masala 50g', 'pack', 130, 250], ['Shan Karahi Masala 50g', 'pack', 135, 200], ['National Chaat Masala 100g', 'pack', 160, 180],
    ['Shan Nihari Masala 60g', 'pack', 140, 180], ['National Garam Masala 50g', 'pack', 150, 160], ['Mehran Red Chilli Powder 200g', 'pack', 260, 140]] },
  'Dairy & Eggs': { tax: 0, items: [
    ["Olper's Full Cream Milk 1L", 'pack', 330, 200], ['Nestle Milkpak 1L', 'pack', 320, 200], ['Nurpur Butter 200g', 'pack', 520, 90],
    ['Dairy Omung Eggs (Dozen)', 'dozen', 420, 120], ['Dahi Fresh Yogurt 1kg', 'pack', 290, 110], ['Nestle Everyday Tea Whitener 1kg', 'pack', 980, 80]] },
  'Tea & Beverages': { tax: 0.18, items: [
    ['Tapal Danedar Tea 430g', 'pack', 640, 150], ['Lipton Yellow Label Tea 430g', 'pack', 690, 140], ['Vital Tea 430g', 'pack', 610, 120],
    ['Nescafe Classic Coffee 50g', 'jar', 760, 90], ['Pepsi 1.5L', 'bottle', 220, 220], ['Nestle Pure Life Water 1.5L', 'bottle', 110, 300]] },
  'Condiments & Sauces': { tax: 0.18, items: [
    ['National Tomato Ketchup 500g', 'bottle', 350, 140], ['Shezan Mango Pickle 400g', 'jar', 310, 100], ['Knorr Chilli Garlic Sauce 300g', 'bottle', 280, 110],
    ['National Mayonnaise 475ml', 'bottle', 420, 90], ['Shan Tamarind Chutney 300g', 'jar', 240, 100], ['Heinz Soya Sauce 150ml', 'bottle', 190, 120]] },
  'Rice & Flour': { tax: 0, items: [
    ['Guard Super Kernel Basmati Rice 5kg', 'bag', 2150, 70], ['Kisan Basmati Rice 1kg', 'bag', 460, 120], ['Sunridge Atta 10kg', 'bag', 1650, 60],
    ['Dawn Fine Atta 5kg', 'bag', 880, 80], ['Maida Fine White Flour 1kg', 'bag', 190, 100], ['Besan Gram Flour 1kg', 'bag', 330, 90]] },
  'Cooking Oil & Ghee': { tax: 0.18, items: [
    ['Dalda Cooking Oil 1L', 'pouch', 590, 140], ['Habib Cooking Oil 5L', 'bottle', 2850, 60], ['Eva Banaspati Ghee 1kg', 'pouch', 640, 100],
    ['Dalda Banaspati Ghee 2.5kg', 'tin', 1550, 50], ['Seasons Canola Oil 3L', 'bottle', 1790, 55], ["Olper's Desi Ghee 500g", 'tin', 980, 70]] },
  'Snacks & Confectionery': { tax: 0.18, items: [
    ['Prince Biscuit', 'pack', 50, 300], ['Lays Masala 80g', 'pack', 100, 250], ['Kurkure Chutney Chaska 70g', 'pack', 80, 250],
    ['Peek Freans Sooper 6-Pack', 'pack', 70, 200], ['Cadbury Dairy Milk 45g', 'bar', 220, 150], ['Hilal Salted Nimco 200g', 'pack', 170, 130]] },
  'Personal Care': { tax: 0.18, items: [
    ['Lux Soft Touch Soap 130g', 'bar', 140, 200], ['Safeguard Soap 130g', 'bar', 150, 200], ['Head & Shoulders Shampoo 360ml', 'bottle', 790, 90],
    ['Sensodyne Toothpaste 100g', 'tube', 640, 100], ['Dove Body Lotion 250ml', 'bottle', 880, 70], ['Gillette Guard Razor', 'pack', 220, 110]] },
  'Household Cleaners': { tax: 0.18, items: [
    ['Surf Excel Detergent 1kg', 'pack', 590, 130], ['Ariel Washing Powder 1kg', 'pack', 640, 120], ['Harpic Toilet Cleaner 500ml', 'bottle', 380, 110],
    ['Vim Dishwash Liquid 500ml', 'bottle', 330, 120], ['Dettol Antiseptic 250ml', 'bottle', 450, 100], ['Mortein Insect Killer 400ml', 'can', 540, 80]] },
};

function ean13(body12) {
  const sum = body12.split('').reduce((acc, d, i) => acc + Number(d) * (i % 2 ? 3 : 1), 0);
  return body12 + String((10 - (sum % 10)) % 10);
}

function buildProducts() {
  const out = [];
  let n = 0;
  for (const [category, { tax, items }] of Object.entries(CATALOG)) {
    for (const [name, unit, price, stock] of items) {
      n += 1;
      out.push({ barcode: ean13(`896400${String(100 + n).padStart(6, '0')}`), name, category, unit, price, tax_rate: tax, stock_quantity: stock,
        description: `${name} - ${category.toLowerCase()}.` });
    }
  }
  return out;
}

async function main() {
  const removeArg = process.argv.indexOf('--remove');
  const toRemove = removeArg > -1 ? String(process.argv[removeArg + 1] || '').split(',').filter(Boolean) : [];
  const products = buildProducts();
  for (const p of products) await productService.createProduct(p);
  for (const barcode of toRemove) await productService.deleteProduct(barcode);
  console.log(`Seeded ${products.length} products across ${Object.keys(CATALOG).length} categories; removed ${toRemove.length}.`);
}

if (require.main === module) {
  main().then(() => process.exit(0)).catch((e) => { console.error('Seeding failed:', e.message); process.exit(1); });
}
module.exports = { buildProducts, ean13, CATALOG };
