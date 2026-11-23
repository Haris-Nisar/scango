const express = require('express');
const router = express.Router();
const receiptController = require('../controllers/receipt.controller');
const { verifyAuth } = require('../middlewares/auth.middleware');

/**
 * Receipt Routes
 * Base Path: /api/v1/receipts
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14.5 & 19
 */

// 1. Generate QR receipt for a paid session (SG-036)
router.post(
  '/generate',
  verifyAuth,
  (req, res, next) => receiptController.generateReceipt(req, res, next)
);

// 2. Query QR receipt by Session ID
router.get(
  '/:sessionId',
  verifyAuth,
  (req, res, next) => receiptController.getReceipt(req, res, next)
);

// 3. Verify raw QR payload HMAC-SHA256 signature
router.post(
  '/verify',
  verifyAuth,
  (req, res, next) => receiptController.verifyReceipt(req, res, next)
);

module.exports = router;
