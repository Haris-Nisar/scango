/**
 * Product Catalog & Barcode Scanner Routes
 * Order is strictly maintained: static endpoints (/search, /categories) before parameterized (/:barcode).
 */

const express = require('express');
const router = express.Router();
const productController = require('../controllers/product.controller');
const { verifyAuth } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');

// Public endpoints (Customer browsing & barcode scanning)
// GET /api/v1/products/search - Search & filter products by keyword / category
router.get('/search', (req, res, next) => productController.search(req, res, next));

// GET /api/v1/products/categories - Distinct categories list
router.get('/categories', (req, res, next) => productController.getCategories(req, res, next));

// Management & Admin endpoints (Upload, edit, delete products)
// POST /api/v1/products/upload-image - Upload product image file
router.post('/upload-image', verifyAuth, requireRole(['STORE_MANAGER', 'ADMIN']), (req, res, next) => productController.uploadImage(req, res, next));

// GET /api/v1/products/:barcode - Barcode Lookup
router.get('/:barcode', (req, res, next) => productController.lookupBarcode(req, res, next));

// Management & Admin endpoints (Upload, edit, delete products)
// POST /api/v1/products - Upload new product
router.post('/', verifyAuth, requireRole(['STORE_MANAGER', 'ADMIN']), (req, res, next) => productController.create(req, res, next));

// PUT /api/v1/products/:barcode - Update product
router.put('/:barcode', verifyAuth, requireRole(['STORE_MANAGER', 'ADMIN']), (req, res, next) => productController.update(req, res, next));

// DELETE /api/v1/products/:barcode - Delete product
router.delete('/:barcode', verifyAuth, requireRole(['STORE_MANAGER', 'ADMIN']), (req, res, next) => productController.delete(req, res, next));

module.exports = router;
