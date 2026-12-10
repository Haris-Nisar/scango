/**
 * Product Domain Service
 * Handles product catalog querying, barcode resolution, search, and category filtering against Cloud Firestore.
 */

const { db } = require('../config/firebase');
const logger = require('../config/logger');
const taxes = require('./tax.service');

async function applyAssignedRate(product, rates) {
  const id = product.tax_rate_id;
  if (!id) return product;
  if (!rates.has(id)) rates.set(id, taxes.getRate(id));
  const tax = await rates.get(id);
  return { ...product, tax_rate: tax.enabled ? tax.rate : 0 };
}

class ProductService {
  /**
   * Retrieve product document by its physical barcode
   * @param {string} barcode - Product EAN/UPC barcode
   * @returns {Promise<Object|null>} Product record or null if not found/inactive
   */
  async getProductByBarcode(barcode, rates = new Map()) {
    try {
      const cleanBarcode = String(barcode).trim();
      const docRef = db.collection('products').doc(cleanBarcode);
      const doc = await docRef.get();

      if (!doc || !doc.exists) {
        logger.info(`Product barcode lookup miss: ${cleanBarcode}`);
        return null;
      }

      const record = doc.data();
      const price = Math.round(Number(record.price ?? record.unit_price) * 100) / 100;
      const product = { ...record, barcode: cleanBarcode, price, unit_price: price };

      // Check if product is active
      if (product.is_active === false) {
        logger.warn(`Product barcode ${cleanBarcode} exists but is marked inactive`);
        return { ...product, isInactive: true };
      }

      logger.debug(`Product found for barcode ${cleanBarcode}: ${product.name}`);
      return await applyAssignedRate(product, rates);
    } catch (error) {
      logger.error(`Error in getProductByBarcode (${barcode}): ${error.message}`);
      throw error;
    }
  }

  /**
   * Search active products by keyword and/or category filter with pagination
   * @param {Object} options
   * @param {string} [options.query] - Case-insensitive keyword matching name, description, brand, or barcode
   * @param {string} [options.category] - Category name filter
   * @param {number} [options.limit=20] - Number of items to return
   * @param {number} [options.offset=0] - Number of items to skip
   * @returns {Promise<{ products: Array, total: number, limit: number, offset: number }>}
   */
  async searchProducts({ query = '', category = '', limit = 20, offset = 0 } = {}) {
    try {
      const cleanQuery = typeof query === 'string' ? query.trim().toLowerCase() : '';
      const cleanCategory = typeof category === 'string' ? category.trim().toLowerCase() : '';
      const numLimit = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
      const numOffset = Math.max(0, parseInt(offset, 10) || 0);

      // Fetch all documents from 'products' collection
      // For grocery stores (< 5,000 items), querying active collection provides instantaneous in-memory filtering
      const snapshot = await db.collection('products').get();
      const allProducts = [];

      snapshot.docs.forEach((doc) => {
        const item = doc.data();
        // Ignore inactive or discontinued products
        if (item.is_active !== false) {
          allProducts.push({
            barcode: doc.id,
            ...item,
          });
        }
      });

      // Apply filtering
      let filtered = allProducts;

      // 1. Category Filter
      if (cleanCategory) {
        filtered = filtered.filter((p) => {
          const itemCat = String(p.category || '').toLowerCase();
          return itemCat === cleanCategory || itemCat.includes(cleanCategory);
        });
      }

      // 2. Keyword Search Filter (matching name, description, category, or barcode)
      if (cleanQuery) {
        filtered = filtered.filter((p) => {
          const name = String(p.name || '').toLowerCase();
          const desc = String(p.description || '').toLowerCase();
          const cat = String(p.category || '').toLowerCase();
          const code = String(p.barcode || '').toLowerCase();

          return (
            name.includes(cleanQuery) ||
            desc.includes(cleanQuery) ||
            cat.includes(cleanQuery) ||
            code.includes(cleanQuery)
          );
        });
      }

      const total = filtered.length;
      const paginated = filtered.slice(numOffset, numOffset + numLimit);
      const rates = new Map();

      logger.debug(
        `Product search (query="${cleanQuery}", category="${cleanCategory}", offset=${numOffset}, limit=${numLimit}) returned ${paginated.length}/${total} products`
      );

      return {
        products: await Promise.all(paginated.map(product => applyAssignedRate(product, rates))),
        total,
        limit: numLimit,
        offset: numOffset,
      };
    } catch (error) {
      logger.error(`Error in searchProducts: ${error.message}`);
      throw error;
    }
  }

  /**
   * Retrieve distinct categories of active products with item counts
   * @returns {Promise<Array<{ category: string, count: number }>>}
   */
  async getCategories() {
    try {
      const snapshot = await db.collection('products').get();
      const categoryMap = new Map();

      snapshot.docs.forEach((doc) => {
        const item = doc.data();
        if (item.is_active !== false && item.category) {
          const cat = item.category;
          categoryMap.set(cat, (categoryMap.get(cat) || 0) + 1);
        }
      });

      const categories = Array.from(categoryMap.entries()).map(([category, count]) => ({
        category,
        count,
      }));

      // Sort alphabetically
      categories.sort((a, b) => a.category.localeCompare(b.category));
      return categories;
    } catch (error) {
      logger.error(`Error in getCategories: ${error.message}`);
      throw error;
    }
  }

  /**
   * Create or upload a new product into Cloud Firestore
   * @param {Object} productData
   * @returns {Promise<Object>} Created product
   */
  async createProduct(productData) {
    try {
      const barcode = String(productData.barcode).trim();
      const docRef = db.collection('products').doc(barcode);

      const price = parseFloat(productData.price ?? productData.unit_price) || 0;
      const payload = {
        barcode,
        name: String(productData.name).trim(),
        description: productData.description ? String(productData.description).trim() : '',
        category: String(productData.category).trim(),
        unit_price: price,
        price: price,
        tax_rate: taxes.validateRate(productData.tax_rate ?? 0),
        tax_rate_id: productData.tax_rate_id ?? null,
        stock_quantity: parseInt(productData.stock_quantity, 10) || 100,
        unit: productData.unit ? String(productData.unit).trim() : 'pack',
        image_url: productData.image_url ? String(productData.image_url).trim() : 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80',
        is_active: productData.is_active !== undefined ? Boolean(productData.is_active) : true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      if (payload.tax_rate_id !== null) await taxes.getRate(payload.tax_rate_id);
      await docRef.set(payload, { merge: true });
      logger.info(`Product successfully uploaded: [${barcode}] ${payload.name}`);
      return payload;
    } catch (error) {
      logger.error(`Error in createProduct: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update existing product
   * @param {string} barcode
   * @param {Object} updateData
   * @returns {Promise<Object|null>}
   */
  async updateProduct(barcode, updateData) {
    try {
      const cleanBarcode = String(barcode).trim();
      const docRef = db.collection('products').doc(cleanBarcode);
      const doc = await docRef.get();

      if (!doc || !doc.exists) {
        return null;
      }

      const updates = { ...updateData, updated_at: new Date().toISOString() };
      if (updates.tax_rate !== undefined) taxes.validateRate(updates.tax_rate);
      if (updates.tax_rate_id !== undefined && updates.tax_rate_id !== null) {
        await taxes.getRate(updates.tax_rate_id);
      }
      if (updates.price !== undefined && updates.unit_price === undefined) {
        updates.unit_price = updates.price;
      }
      if (updates.unit_price !== undefined && updates.price === undefined) {
        updates.price = updates.unit_price;
      }

      await docRef.set(updates, { merge: true });
      const updatedDoc = await docRef.get();
      return { barcode: cleanBarcode, ...updatedDoc.data() };
    } catch (error) {
      logger.error(`Error in updateProduct: ${error.message}`);
      throw error;
    }
  }

  /**
   * Delete or deactivate product
   * @param {string} barcode
   * @returns {Promise<boolean>}
   */
  async deleteProduct(barcode) {
    try {
      const cleanBarcode = String(barcode).trim();
      const docRef = db.collection('products').doc(cleanBarcode);
      await docRef.delete();
      logger.info(`Product deleted: ${cleanBarcode}`);
      return true;
    } catch (error) {
      logger.error(`Error in deleteProduct: ${error.message}`);
      throw error;
    }
  }
}

module.exports = new ProductService();
