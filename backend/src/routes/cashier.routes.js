const express = require('express');
const router = express.Router();
const cashierController = require('../controllers/cashier.controller');
const { verifyAuth } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');

/**
 * Cashier Workstation Routes
 * Base Path: /api/v1/cashier
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14.4
 */

// GET /api/v1/cashier/lookup/:query - Lookup session by ID or format (SG-038)
router.get(
  '/lookup/:query',
  verifyAuth,
  requireRole(['CASHIER'], { strict: true }),
  (req, res, next) => cashierController.lookupSession(req, res, next)
);

// POST /api/v1/cashier/verify-payment - Confirm cash payment with OTP (SG-035)
router.post(
  '/verify-payment',
  verifyAuth,
  requireRole(['CASHIER'], { strict: true }),
  (req, res, next) => cashierController.verifyPayment(req, res, next)
);

router.post('/flag-session', verifyAuth, requireRole(['CASHIER'], { strict: true }),
  (req, res, next) => cashierController.flagSession(req, res, next));
router.post('/release-hold', verifyAuth, requireRole(['CASHIER'], { strict: true }),
  (req, res, next) => cashierController.releaseHold(req, res, next));
router.get('/verified-payments', verifyAuth, requireRole(['CASHIER'], { strict: true }),
  (req, res, next) => cashierController.verifiedPayments(req, res, next));

module.exports = router;
