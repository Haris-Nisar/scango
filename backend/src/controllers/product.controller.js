const cache = require('../utils/readCache');
/**
 * Product Controller
 * Handles incoming REST API requests for product catalog, search, and barcode lookups.
 */

const path = require('path');
const fs = require('fs');
const productService = require('../services/product.service');
const { successResponse, errorResponse } = require('../utils/apiResponse');
const logger = require('../config/logger');
const { isValidEan13, isLookupBarcode } = require('../utils/barcode');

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

      // Validate limit if provided (allow up to 250 for management catalog)
      let parsedLimit = 20;
      if (limit !== undefined) {
        parsedLimit = Number(limit);
        if (!Number.isInteger(parsedLimit) || parsedLimit < 1) {
          return errorResponse(res, 'Limit must be a positive integer', 400, 'VALIDATION_FAILED');
        } else if (parsedLimit > 250) {
          parsedLimit = 250;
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

      const revision = cache.revision;
      res.set('Cache-Control', 'no-store');
      if (req.query.revision === revision) return successResponse(res, { unchanged: true, revision });
      const result = await productService.searchProducts({
        query: searchTerm,
        category,
        limit: parsedLimit,
        offset: parsedOffset,
      });

      const diff = process.hrtime(startTime);
      const latencyMs = parseFloat((diff[0] * 1000 + diff[1] / 1e6).toFixed(2));

      return successResponse(res, {
        ...result, revision,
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
      const revision = cache.revision;
      res.set('Cache-Control', 'no-store');
      if (req.query.revision === revision) return successResponse(res, { unchanged: true, revision });
      const categories = await productService.getCategories();
      return successResponse(res, { categories, revision });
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

      // 1. Validate barcode parameter format (13-digit EAN-13; legacy seeded codes share the length)
      if (!barcode || !isLookupBarcode(barcode)) {
        return errorResponse(
          res,
          'Invalid barcode format. Barcode must be a 13-digit EAN-13 code.',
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

  /**
   * POST /api/v1/products
   * Management/Admin endpoint: Upload new product
   */
  async create(req, res, next) {
    try {
      const { barcode, name, category, unit_price, price } = req.body;
      if (!barcode || !isValidEan13(barcode)) {
        return errorResponse(res, 'Barcode must be a valid 13-digit EAN-13 code (check digit included).', 400, 'VALIDATION_FAILED');
      }
      if (!name || !name.trim()) {
        return errorResponse(res, 'Product name is required.', 400, 'VALIDATION_FAILED');
      }
      if (!category || !category.trim()) {
        return errorResponse(res, 'Product category is required.', 400, 'VALIDATION_FAILED');
      }
      const p = unit_price !== undefined ? unit_price : price;
      if (p === undefined || isNaN(p) || Number(p) <= 0) {
        return errorResponse(res, 'Product unit price must be a positive number.', 400, 'VALIDATION_FAILED');
      }

      const created = await productService.createProduct(req.body);
      return successResponse(res, { product: created }, 201, 'Product successfully created');
    } catch (error) {
      logger.error(`ProductController.create failed: ${error.message}`);
      next(error);
    }
  }

  /**
   * PUT /api/v1/products/:barcode
   * Management/Admin endpoint: Update existing product
   */
  async update(req, res, next) {
    try {
      const { barcode } = req.params;
      const updated = await productService.updateProduct(barcode, req.body);
      if (!updated) {
        return errorResponse(res, `Product with barcode ${barcode} not found.`, 404, 'PRODUCT_NOT_FOUND');
      }
      return successResponse(res, { product: updated }, 200, 'Product successfully updated');
    } catch (error) {
      logger.error(`ProductController.update failed: ${error.message}`);
      next(error);
    }
  }

  /**
   * DELETE /api/v1/products/:barcode
   * Management/Admin endpoint: Delete product
   */
  async delete(req, res, next) {
    try {
      const { barcode } = req.params;
      await productService.deleteProduct(barcode);
      return successResponse(res, { barcode }, 200, 'Product successfully removed');
    } catch (error) {
      logger.error(`ProductController.delete failed: ${error.message}`);
      next(error);
    }
  }

  /**
   * POST /api/v1/products/upload-image
   * Management/Admin endpoint: Upload product image file (base64 data URL)
   */
  async uploadImage(req, res, next) {
    try {
      const { image_base64 } = req.body;
      if (!image_base64) {
        return errorResponse(res, 'No image data provided. Expected image_base64.', 400, 'VALIDATION_FAILED');
      }

      // Extract format & binary buffer from data URL
      const matches = image_base64.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
      let ext = 'png';
      let base64Data = image_base64;

      if (matches) {
        ext = matches[1] === 'jpeg' ? 'jpg' : matches[1];
        base64Data = matches[2];
      }

      const buffer = Buffer.from(base64Data, 'base64');
      const safeExt = ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext.toLowerCase()) ? ext.toLowerCase() : 'png';
      const safeFilename = `prod_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${safeExt}`;

      if (buffer.length > 900 * 1024) {
        return errorResponse(res, 'Image is too large. Please use an image under 900 KB.', 413, 'VALIDATION_FAILED');
      }

      // Persist in Firestore (host disk is ephemeral); keep a disk copy as a cache.
      const { db } = require('../config/firebase');
      await db.collection('product_images').doc(safeFilename).set({
        content_type: 'image/' + (safeExt === 'jpg' ? 'jpeg' : safeExt),
        data: buffer.toString('base64'),
        created_at: new Date().toISOString(),
      });
      try {
        fs.writeFileSync(path.join(__dirname, '../../public/uploads/products', safeFilename), buffer);
      } catch (diskError) {
        logger.warn('Product image disk cache skipped: ' + diskError.message);
      }

      const host = req.get('host') || 'localhost:5000';
      const isLocal = /^(localhost|127\.0\.0\.1)(:|$)/.test(host);
      const protocol = isLocal ? (req.protocol || 'http') : 'https';
      const imageUrl = `${protocol}://${host}/uploads/products/${safeFilename}`;

      logger.info(`Product image uploaded successfully: ${safeFilename} (${buffer.length} bytes)`);

      return successResponse(res, {
        image_url: imageUrl,
        filename: safeFilename,
        size_bytes: buffer.length
      }, 201, 'Image successfully uploaded');
    } catch (error) {
      logger.error(`ProductController.uploadImage failed: ${error.message}`);
      next(error);
    }
  }
}

module.exports = new ProductController();
