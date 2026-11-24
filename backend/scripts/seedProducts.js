/**
 * Product Catalog Data Seeder (SG-012)
 * Seeds 25+ realistic Pakistani retail products into Cloud Firestore `/products/{barcode}`.
 *
 * Usage:
 *   node scripts/seedProducts.js
 *   npm run seed:products
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { db } = require('../src/config/firebase');
const logger = require('../src/config/logger');

const DEFAULT_PRODUCTS = [
  {
    barcode: '8964000101114',
    name: 'Shan Biryani Masala 50g',
    description: 'Traditional Pakistani biryani recipe mix with authentic aromatic spices.',
    category: 'Spices & Recipe Mixes',
    unit_price: 130.00,
    price: 130.00,
    tax_rate: 0.18,
    stock_quantity: 250,
    unit: 'pack',
    image_url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964000101121',
    name: 'Shan Korma Masala 50g',
    description: 'Rich gravy spice mix for classic Pakistani mutton/chicken korma.',
    category: 'Spices & Recipe Mixes',
    unit_price: 130.00,
    price: 130.00,
    tax_rate: 0.18,
    stock_quantity: 200,
    unit: 'pack',
    image_url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964000101138',
    name: 'Shan Nihari Masala 60g',
    description: 'Spicy slow-cooked beef stew mix with traditional herbs.',
    category: 'Spices & Recipe Mixes',
    unit_price: 140.00,
    price: 140.00,
    tax_rate: 0.18,
    stock_quantity: 180,
    unit: 'pack',
    image_url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964000201012',
    name: 'National Tomato Ketchup 500g',
    description: 'Rich tomato ketchup made from fresh red sun-ripened tomatoes.',
    category: 'Condiments & Sauces',
    unit_price: 350.00,
    price: 350.00,
    tax_rate: 0.18,
    stock_quantity: 120,
    unit: 'bottle',
    image_url: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964000201029',
    name: 'National Chilli Garlic Sauce 500g',
    description: 'Spicy and tangy dip with crushed red chillies and fragrant garlic.',
    category: 'Condiments & Sauces',
    unit_price: 370.00,
    price: 370.00,
    tax_rate: 0.18,
    stock_quantity: 110,
    unit: 'bottle',
    image_url: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964000201036',
    name: 'National Mango Pickle 1kg',
    description: 'Traditional Pakistani spicy mango pickle preserved in mustard oil.',
    category: 'Condiments & Sauces',
    unit_price: 580.00,
    price: 580.00,
    tax_rate: 0.18,
    stock_quantity: 75,
    unit: 'jar',
    image_url: 'https://images.unsplash.com/photo-1589135233689-d567c9c0f994?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964000301019',
    name: "Olper's Full Cream Milk 1 Litre",
    description: 'Pure, wholesome homogenized full cream UHT dairy milk.',
    category: 'Dairy & Eggs',
    unit_price: 290.00,
    price: 290.00,
    tax_rate: 0.00, // Essential food tax exempt
    stock_quantity: 300,
    unit: 'tetra pack',
    image_url: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964000301026',
    name: 'MilkPak UHT Milk 1 Litre',
    description: 'Nestle MilkPak standardized pure dairy milk.',
    category: 'Dairy & Eggs',
    unit_price: 295.00,
    price: 295.00,
    tax_rate: 0.00,
    stock_quantity: 280,
    unit: 'tetra pack',
    image_url: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964000301033',
    name: 'Nurpur Salted Butter 200g',
    description: 'Creamy Pakistani dairy table butter with a pinch of sea salt.',
    category: 'Dairy & Eggs',
    unit_price: 420.00,
    price: 420.00,
    tax_rate: 0.18,
    stock_quantity: 90,
    unit: 'pack',
    image_url: 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964000401016',
    name: 'Tapal Danedar Black Tea 450g',
    description: 'Granular premium Kenyan blend black tea with strong aroma.',
    category: 'Beverages',
    unit_price: 680.00,
    price: 680.00,
    tax_rate: 0.18,
    stock_quantity: 160,
    unit: 'box',
    image_url: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964000401023',
    name: 'Lipton Yellow Label Tea 400g',
    description: 'Finest hand-picked tea leaves for refreshing taste.',
    category: 'Beverages',
    unit_price: 660.00,
    price: 660.00,
    tax_rate: 0.18,
    stock_quantity: 140,
    unit: 'box',
    image_url: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964000501013',
    name: 'Rooh Afza Syrup 800ml',
    description: 'The Summer Drink of the East. Herbal cooling cordial concentrate.',
    category: 'Beverages',
    unit_price: 450.00,
    price: 450.00,
    tax_rate: 0.18,
    stock_quantity: 190,
    unit: 'bottle',
    image_url: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964000601010',
    name: 'Pakola Ice Cream Soda 250ml Can',
    description: 'Iconic Pakistani sparkling ice cream soda green drink.',
    category: 'Beverages',
    unit_price: 90.00,
    price: 90.00,
    tax_rate: 0.18,
    stock_quantity: 350,
    unit: 'can',
    image_url: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964000701017',
    name: 'Kolson Slanty Jalapeno 40g',
    description: 'Crunchy hollow potato tube snack with zesty jalapeno seasoning.',
    category: 'Snacks & Confectionery',
    unit_price: 50.00,
    price: 50.00,
    tax_rate: 0.18,
    stock_quantity: 400,
    unit: 'pack',
    image_url: 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964000701024',
    name: 'Kurkure Chutney Chaska 45g',
    description: 'Tedhe-medhe crunchy corn puffs with tangy chutney punch.',
    category: 'Snacks & Confectionery',
    unit_price: 50.00,
    price: 50.00,
    tax_rate: 0.18,
    stock_quantity: 350,
    unit: 'pack',
    image_url: 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964000701031',
    name: 'Lays Masala Potato Chips 65g',
    description: 'Crispy golden potato chips with Pakistani chatpata masala flavour.',
    category: 'Snacks & Confectionery',
    unit_price: 100.00,
    price: 100.00,
    tax_rate: 0.18,
    stock_quantity: 220,
    unit: 'pack',
    image_url: 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964000801014',
    name: 'LU Prince Chocolate Biscuits Half Roll',
    description: 'Crunchy sandwich biscuits filled with rich dark chocolate cream.',
    category: 'Snacks & Confectionery',
    unit_price: 60.00,
    price: 60.00,
    tax_rate: 0.18,
    stock_quantity: 280,
    unit: 'pack',
    image_url: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964000901011',
    name: 'Guard Supreme Basmati Rice 5kg',
    description: 'Aged extra long grain fragrant Pakistani basmati rice.',
    category: 'Pantry & Staples',
    unit_price: 1950.00,
    price: 1950.00,
    tax_rate: 0.00,
    stock_quantity: 80,
    unit: 'bag',
    image_url: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964000901028',
    name: 'Mehran Super Kernel Basmati Rice 1kg',
    description: 'Super kernel basmati rice selected from the fertile Punjab plains.',
    category: 'Pantry & Staples',
    unit_price: 420.00,
    price: 420.00,
    tax_rate: 0.00,
    stock_quantity: 150,
    unit: 'bag',
    image_url: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964001001017',
    name: 'Dalda Cooking Oil 1 Litre Pouch',
    description: 'Triple refined pure cooking oil rich in Vitamin A, D, and E.',
    category: 'Pantry & Staples',
    unit_price: 540.00,
    price: 540.00,
    tax_rate: 0.00,
    stock_quantity: 175,
    unit: 'pouch',
    image_url: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964001001024',
    name: 'Sufi Canola Oil 1 Litre Pouch',
    description: 'Low-cholesterol heart healthy Canadian canola seed cooking oil.',
    category: 'Pantry & Staples',
    unit_price: 530.00,
    price: 530.00,
    tax_rate: 0.00,
    stock_quantity: 160,
    unit: 'pouch',
    image_url: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964001101014',
    name: "Mitchell's Mixed Fruit Jam 450g",
    description: 'Sweet spread cooked with assorted natural fruit pulps.',
    category: 'Breakfast & Spreads',
    unit_price: 390.00,
    price: 390.00,
    tax_rate: 0.18,
    stock_quantity: 85,
    unit: 'jar',
    image_url: 'https://images.unsplash.com/photo-1589135233689-d567c9c0f994?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964001201011',
    name: 'Fauji Corn Flakes 250g',
    description: 'Crispy toasted golden corn cereal fortified with iron and vitamins.',
    category: 'Breakfast & Spreads',
    unit_price: 340.00,
    price: 340.00,
    tax_rate: 0.18,
    stock_quantity: 95,
    unit: 'box',
    image_url: 'https://images.unsplash.com/photo-1521483451569-e33803c0330c?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964001301018',
    name: 'Dettol Antiseptic Liquid 250ml',
    description: 'Hospital grade germ protection liquid for skin disinfection and first aid.',
    category: 'Personal Care & Hygiene',
    unit_price: 480.00,
    price: 480.00,
    tax_rate: 0.18,
    stock_quantity: 110,
    unit: 'bottle',
    image_url: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
  {
    barcode: '8964001401015',
    name: 'Safeguard Pure White Soap Bar 115g',
    description: 'Antibacterial body wash soap bar for comprehensive family protection.',
    category: 'Personal Care & Hygiene',
    unit_price: 120.00,
    price: 120.00,
    tax_rate: 0.18,
    stock_quantity: 320,
    unit: 'bar',
    image_url: 'https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?auto=format&fit=crop&w=400&q=80',
    is_active: true,
  },
];

/**
 * Seed or update products collection in Cloud Firestore
 * @param {Array} productList - List of products to seed
 * @returns {Promise<Array>} List of seeded product records
 */
async function seedProducts(productList = DEFAULT_PRODUCTS) {
  logger.info(`Starting product catalog seeding for ${productList.length} items...`);
  const results = [];

  for (const item of productList) {
    const docRef = db.collection('products').doc(item.barcode);
    const existingDoc = await docRef.get();
    const now = new Date().toISOString();

    const productData = {
      barcode: item.barcode,
      name: item.name,
      description: item.description,
      category: item.category,
      unit_price: item.unit_price,
      price: item.price,
      tax_rate: item.tax_rate,
      stock_quantity: item.stock_quantity,
      unit: item.unit,
      image_url: item.image_url,
      is_active: item.is_active ?? true,
      updated_at: now,
      created_at: existingDoc.exists && existingDoc.data().created_at ? existingDoc.data().created_at : now,
    };

    await docRef.set(productData, { merge: true });
    logger.debug(`Seeded product: [${item.barcode}] ${item.name} - PKR ${item.price}`);
    results.push(productData);
  }

  logger.info(`🎉 Successfully seeded ${results.length} products into /products collection.`);
  return results;
}

// Execute directly if run via CLI
if (require.main === module) {
  seedProducts()
    .then((seeded) => {
      console.log('\n========================================');
      console.log(`✅ Product Seeding Completed Successfully!`);
      console.log(`Total Products Seeded: ${seeded.length}`);
      console.log('========================================\n');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Product Seeding Failed:', error.message);
      process.exit(1);
    });
}

module.exports = {
  DEFAULT_PRODUCTS,
  seedProducts,
};
