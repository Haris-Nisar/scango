/**
 * Product Catalog & Barcode Scanner Routes
 * Order is strictly maintained: static endpoints (/search, /categories) before parameterized (/:barcode).
 */

const express = require('express');
const router = express.Router();
const productController = require('../controllers/product.controller');

// GET /api/v1/products/search - Search & filter products by keyword / category
router.get('/search', (req, res, next) => productController.search(req, res, next));

// GET /api/v1/products/categories - Distinct categories list
router.get('/categories', (req, res, next) => productController.getCategories(req, res, next));

// GET /api/v1/products/:barcode - Barcode Lookup
router.get('/:barcode', (req, res, next) => productController.lookupBarcode(req, res, next));

module.exports = router;
