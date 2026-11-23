const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/payment.controller');
const { verifyAuth } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');

/**
 * Payment Gateway Routes
 * Base Path: /api/v1/payments
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14
 */

// 1. Customer initiates online direct debit payment (JazzCash / EasyPaisa / Card)
router.post(
  '/online/initiate',
  verifyAuth,
  requireRole(['CUSTOMER']),
  paymentController.initiatePayment
);

// 2. Gateway IPN Webhook callback (Public, authenticated via HMAC-SHA256 signature)
router.post(
  '/online/webhook',
  paymentController.handleWebhook
);

// 3. Check transaction and payment status
router.get(
  '/status/:transaction_id',
  verifyAuth,
  paymentController.getPaymentStatus
);

// 4. Academic Simulation: Deterministic IPN Webhook Callback Trigger
router.post(
  '/sandbox/simulate-callback',
  paymentController.simulateSandboxCallback
);

// 5. Academic Simulation: One-Step Instant Pay Settlement
router.post(
  '/sandbox/instant-pay',
  verifyAuth,
  requireRole(['CUSTOMER']),
  paymentController.instantSandboxPay
);

// 6. Cash Checkout: Customer requests 10-minute Cash OTP (SG-033)
router.post(
  '/cash/request-otp',
  verifyAuth,
  requireRole(['CUSTOMER']),
  paymentController.requestCashOtp
);

module.exports = router;
