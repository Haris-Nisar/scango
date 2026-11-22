/**
 * Product Controller
 * Handles incoming REST API requests for product catalog, search, and barcode lookups.
 */

const productService = require('../services/product.service');
const { successResponse, errorResponse } = require('../utils/apiResponse');
const logger = require('../config/logger');

class ProductController {
  /**
   * GET /api/v1/products/search
   * Search active products by keyword and/or category filter with pagination
   */
  async search(req, res, next) {
    const startTime = process.hrtime();
    try {
      const { q, query, category, limit, offset } = req.query;
      const searchTerm = q !== undefined ? q : query;

      // Validate limit if provided
      let parsedLimit = 20;
      if (limit !== undefined) {
        parsedLimit = Number(limit);
        if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
          return errorResponse(
            res,
            'Query parameter "limit" must be an integer between 1 and 100.',
            400,
            'VALIDATION_FAILED',
            { limit }
          );
        }
      }

      // Validate offset if provided
      let parsedOffset = 0;
      if (offset !== undefined) {
        parsedOffset = Number(offset);
        if (!Number.isInteger(parsedOffset) || parsedOffset < 0) {
          return errorResponse(
            res,
            'Query parameter "offset" must be a non-negative integer.',
            400,
            'VALIDATION_FAILED',
            { offset }
          );
        }
      }

      const result = await productService.searchProducts({
        query: searchTerm,
        category,
        limit: parsedLimit,
        offset: parsedOffset,
      });

      const diff = process.hrtime(startTime);
      const latencyMs = parseFloat((diff[0] * 1000 + diff[1] / 1e6).toFixed(2));

      return successResponse(res, {
        ...result,
        latency_ms: latencyMs,
      });
    } catch (error) {
      logger.error(`ProductController.search failed: ${error.message}`);
      next(error);
    }
  }

  /**
   * GET /api/v1/products/categories
   * Retrieve all distinct categories with product counts
   */
  async getCategories(req, res, next) {
    try {
      const categories = await productService.getCategories();
      return successResponse(res, { categories });
    } catch (error) {
      logger.error(`ProductController.getCategories failed: ${error.message}`);
      next(error);
    }
  }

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
      const latencyMs = parseFloat((diff[0] * 1000 + diff[1] / 1e6).toFixed(2));
      logger.debug(`Barcode lookup completed in ${latencyMs}ms for ${barcode}`);

      return successResponse(res, {
        product,
        latency_ms: latencyMs,
      });
    } catch (error) {
      logger.error(`lookupBarcode failed: ${error.message}`);
      next(error);
    }
  }
}

module.exports = new ProductController();
