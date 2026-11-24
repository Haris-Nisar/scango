const express = require('express');
const router = express.Router();
const managerController = require('../controllers/manager.controller');
const { verifyAuth } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');

/**
 * Store Manager Analytics & Operations Routes
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 13
 */

// All manager routes require valid JWT and STORE_MANAGER role
router.use(verifyAuth);
router.use(requireRole(['STORE_MANAGER']));

/**
 * GET /api/v1/manager/metrics
 * Returns floor occupancy, hourly sales curve, payment distribution, and fraud alerts
 */
router.get('/metrics', managerController.getMetrics);

module.exports = router;
