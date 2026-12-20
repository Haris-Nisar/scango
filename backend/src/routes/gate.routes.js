const express = require('express');
const router = express.Router();
const gateController = require('../controllers/gate.controller');
const { verifyAuth } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');

/**
 * Gate Guard Workstation Routes
 * Base Path: /api/v1/gate
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14.5
 */

router.get(['/sessions', '/arrivals'], verifyAuth, requireRole(['GATE_GUARD'], { strict: true }),
  (req, res, next) => gateController.recentSessions(req, res, next));

router.get('/stats', verifyAuth, requireRole(['GATE_GUARD'], { strict: true }),
  (req, res, next) => gateController.stats(req, res, next));

router.get('/exit-logs', verifyAuth, requireRole(['GATE_GUARD'], { strict: true }),
  (req, res, next) => gateController.exitLogs(req, res, next));

// POST /api/v1/gate/verify-receipt - Verify customer QR receipt at exit (SG-041)
router.post(
  '/verify-receipt',
  verifyAuth,
  requireRole(['GATE_GUARD'], { strict: true }),
  (req, res, next) => gateController.verifyReceipt(req, res, next)
);

// POST /api/v1/gate/check-in - Customer scans Gate Counter QR to push receipt to Gate screen
router.post(
  '/check-in',
  verifyAuth,
  (req, res, next) => gateController.checkIn(req, res, next)
);

// POST /api/v1/gate/clear-exit - Invalidate exit token and clear exit (SG-044)
router.post(
  '/clear-exit',
  verifyAuth,
  requireRole(['GATE_GUARD'], { strict: true }),
  (req, res, next) => gateController.clearExit(req, res, next)
);

module.exports = router;
