/**
 * Product Controller
 * Handles incoming REST API requests for product catalog and barcode lookups.
 */

const productService = require('../services/product.service');
const { successResponse, errorResponse } = require('../utils/apiResponse');
const logger = require('../config/logger');

class ProductController {
  /**
   * GET /api/v1/products/:barcode
   * Barcode lookup endpoint with sub-100ms response goal
   */
  async lookupBarcode(req, res, next) {
    const startTime = process.hrtime();
    try {
      const { barcode } = req.params;

      // 1. Validate barcode parameter format (8 to 14 numeric digits)
      if (!barcode || !/^\d{8,14}$/.test(barcode.trim())) {
        return errorResponse(
          res,
          'Invalid barcode format. Barcode must consist of 8 to 14 numeric digits.',
          400,
          'VALIDATION_FAILED',
          { barcode }
        );
      }

      // 2. Query Product Service
      const product = await productService.getProductByBarcode(barcode.trim());

      // 3. Handle non-existent products
      if (!product) {
        return errorResponse(
          res,
          `No active product found matching barcode "${barcode}".`,
          404,
          'PRODUCT_NOT_FOUND',
          { barcode }
        );
      }

      // 4. Handle inactive products
      if (product.isInactive) {
        return errorResponse(
          res,
          `Product "${product.name}" is currently inactive or discontinued in this store.`,
          404,
          'PRODUCT_INACTIVE',
          { barcode }
        );
      }

      const diff = process.hrtime(startTime);
      const latencyMs = (diff[0] * 1000 + diff[1] / 1e6).toFixed(2);
      logger.debug(`Barcode lookup completed in ${latencyMs}ms for ${barcode}`);

      return successResponse(res, {
        product,
        latency_ms: parseFloat(latencyMs),
      });
    } catch (error) {
      logger.error(`lookupBarcode failed: ${error.message}`);
      next(error);
    }
  }
}

module.exports = new ProductController();
