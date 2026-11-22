/**
 * Product Domain Service
 * Handles product catalog querying and barcode resolution against Cloud Firestore.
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
}

module.exports = new ProductService();
