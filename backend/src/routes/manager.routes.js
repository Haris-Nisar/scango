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

/**
 * Audit Log Endpoints (EPIC-17 / SG-049)
 * GET /api/v1/manager/audit-logs
 * GET /api/v1/manager/audit-logs/:id
 */
router.get('/audit-logs', managerController.getAuditLogs);
router.get('/audit-logs/:id', managerController.getAuditLogById);

/**
 * Security Anomaly Alert Endpoints (EPIC-17 / SG-050)
 * GET /api/v1/manager/security-alerts
 * GET /api/v1/manager/security-alerts/summary
 * PATCH /api/v1/manager/security-alerts/:id/resolve
 */
router.get('/security-alerts', managerController.getSecurityAlerts);
router.get('/security-alerts/summary', managerController.getSecurityAlertsSummary);
router.patch('/security-alerts/:id/resolve', managerController.resolveSecurityAlert);

module.exports = router;
