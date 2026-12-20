const express = require('express');
const router = express.Router();
const managerController = require('../controllers/manager.controller');
const { verifyAuth } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');

/**
 * Store Manager Analytics & Operations Routes
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 13
 */

// All manager routes require valid JWT and STORE_MANAGER or ADMIN role
router.use(verifyAuth);
router.use(requireRole(['STORE_MANAGER', 'ADMIN']));

/**
 * GET /api/v1/manager/metrics
 * Returns floor occupancy, hourly sales curve, payment distribution, and fraud alerts
 */
router.get('/metrics', managerController.getMetrics);
router.get('/usage', async (req, res, next) => {
  try {
    const usage = require('../services/usage.service');
    await usage.refresh();
    res.set('Cache-Control', 'no-store');
    res.json({ success: true, data: usage.report() });
  } catch (err) { next(err); }
});

/**
 * Staff & Credentials Management (Admin Full Access)
 * GET /api/v1/manager/staff
 * POST /api/v1/manager/staff
 * PATCH /api/v1/manager/staff/:id/toggle
 * DELETE /api/v1/manager/staff/:id
 */
router.get('/staff', managerController.getStaffList);
router.post('/staff', requireRole(['ADMIN', 'STORE_MANAGER']), managerController.createStaff);
router.patch('/staff/:id/access', requireRole(['ADMIN', 'STORE_MANAGER']), managerController.updateStaffAccess);
router.patch('/staff/:id/toggle', requireRole(['ADMIN', 'STORE_MANAGER']), managerController.toggleStaffStatus);
router.delete('/staff/:id', requireRole(['ADMIN', 'STORE_MANAGER']), managerController.deleteStaff);

/**
 * Gate Screens & Station Turnstile Control
 * GET /api/v1/manager/stations
 * POST /api/v1/manager/stations/toggle
 * DELETE /api/v1/manager/stations/:id (ADMIN or STORE_MANAGER)
 */
router.post('/stations', managerController.createStation);
router.get('/stations', managerController.getStations);
router.post('/stations/toggle', managerController.toggleStation);
router.delete('/stations/:id', requireRole(['ADMIN', 'STORE_MANAGER']), managerController.deleteStation);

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
