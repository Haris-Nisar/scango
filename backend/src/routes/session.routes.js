/**
 * Shopping Session Routes
 * Base path: /api/v1/sessions
 * All session operations require valid JWT Bearer token authentication.
 */

const express = require('express');
const router = express.Router();
const sessionController = require('../controllers/session.controller');
const { verifyAuth } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');

// Protect all session endpoints with Firebase ID token verification
router.use(verifyAuth);

// POST /api/v1/sessions/start - Initialize shopping session
router.post('/start', (req, res, next) => sessionController.startSession(req, res, next));

// GET /api/v1/sessions/active - Get authenticated customer's ongoing session
router.get('/active', (req, res, next) => sessionController.getActiveSession(req, res, next));

// POST /api/v1/sessions/sweep-abandoned - Administrative sweeper for expired/abandoned sessions (>90 min)
router.post(
  '/sweep-abandoned',
  requireRole(['STORE_MANAGER']),
  (req, res, next) => sessionController.sweepAbandoned(req, res, next)
);

// GET /api/v1/sessions/:id - Get session details by ID
router.get('/:id', (req, res, next) => sessionController.getSessionById(req, res, next));

// POST /api/v1/sessions/:id/items - Add scanned item to cart (SG-024)
router.post(
  '/:id/items',
  requireRole(['CUSTOMER']),
  (req, res, next) => sessionController.addItemToCart(req, res, next)
);

// PATCH /api/v1/sessions/:id/items/:barcode - Modify item quantity in cart (SG-025)
router.patch(
  '/:id/items/:barcode',
  requireRole(['CUSTOMER']),
  (req, res, next) => sessionController.updateItemQuantity(req, res, next)
);

// DELETE /api/v1/sessions/:id/items - Clear all items from cart (SG-027)
router.delete(
  '/:id/items',
  requireRole(['CUSTOMER']),
  (req, res, next) => sessionController.clearCart(req, res, next)
);

// DELETE /api/v1/sessions/:id/items/:barcode - Remove item from cart (SG-025)
router.delete(
  '/:id/items/:barcode',
  requireRole(['CUSTOMER']),
  (req, res, next) => sessionController.removeItemFromCart(req, res, next)
);

// POST /api/v1/sessions/:id/cancel - Cancel active/unpaid shopping session
router.post('/:id/cancel', (req, res, next) => sessionController.cancelSession(req, res, next));

// DELETE /api/v1/sessions/:id/history - Hide session from customer's history
router.delete('/:id/history', (req, res, next) => sessionController.hideFromHistory(req, res, next));

module.exports = router;
