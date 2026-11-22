/**
 * Product Domain Service
 * Handles product catalog querying, barcode resolution, search, and category filtering against Cloud Firestore.
 */

const { db } = require('../config/firebase');
const logger = require('../config/logger');

class ProductService {
  /**
   * Retrieve product document by its physical barcode
   * @param {string} barcode - Product EAN/UPC barcode
   * @returns {Promise<Object|null>} Product record or null if not found/inactive
   */
  async getProductByBarcode(barcode) {
    try {
      const cleanBarcode = String(barcode).trim();
      const docRef = db.collection('products').doc(cleanBarcode);
      const doc = await docRef.get();

      if (!doc || !doc.exists) {
        logger.info(`Product barcode lookup miss: ${cleanBarcode}`);
        return null;
      }

      const product = doc.data();

      // Check if product is active
      if (product.is_active === false) {
        logger.warn(`Product barcode ${cleanBarcode} exists but is marked inactive`);
        return { ...product, isInactive: true };
      }

      logger.debug(`Product found for barcode ${cleanBarcode}: ${product.name}`);
      return product;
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

      logger.debug(
        `Product search (query="${cleanQuery}", category="${cleanCategory}", offset=${numOffset}, limit=${numLimit}) returned ${paginated.length}/${total} products`
      );

      return {
        products: paginated,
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
}

module.exports = new ProductService();
