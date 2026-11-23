/**
 * Checkout Routes
 * Base path: /api/v1/checkout
 * All checkout operations require valid JWT Bearer token authentication and CUSTOMER role.
 */

const express = require('express');
const router = express.Router();
const checkoutController = require('../controllers/checkout.controller');
const { verifyAuth } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');

// Protect all checkout endpoints with Firebase ID token verification
router.use(verifyAuth);

// POST /api/v1/checkout/validate - Validate stock, freeze cart prices, lock session into PENDING_PAYMENT (SG-028)
router.post(
  '/validate',
  requireRole(['CUSTOMER']),
  (req, res, next) => checkoutController.validateAndFreezeCart(req, res, next)
);

module.exports = router;
