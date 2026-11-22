/**
 * Product Catalog & Barcode Scanner Routes
 */

const express = require('express');
const router = express.Router();
const productController = require('../controllers/product.controller');

// GET /api/v1/products/:barcode - Barcode Lookup
router.get('/:barcode', (req, res, next) => productController.lookupBarcode(req, res, next));

module.exports = router;
