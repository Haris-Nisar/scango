const managerService = require('../services/manager.service');
const auditService = require('../services/audit.service');
const anomalyService = require('../services/anomaly.service');
const { successResponse, errorResponse } = require('../utils/apiResponse');

/**
 * Store Manager Operations Controller
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 13 & 20
 */
class ManagerController {
  /**
   * GET /api/v1/manager/metrics
   * Retrieves comprehensive real-time store metrics, financial totals, and fraud alerts
   */
  async getMetrics(req, res, next) {
    try {
      const storeId = req.query.store_id || 'STORE-ISB-01';
      const managerUid = req.user.uid;
      const managerRole = req.user.role;
      const period = req.query.period === 'weekly' ? 'weekly' : 'daily';

      const metrics = await managerService.getMetrics({
        storeId,
        managerUid,
        managerRole,
        period,
        date: req.query.date,
      });

      return successResponse(res, metrics, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/manager/audit-logs
   * Retrieves centralized audit logs with filtering and pagination
   */
  async getAuditLogs(req, res, next) {
    try {
      const { session_id, actor_uid, event_type, action, limit, offset } = req.query;

      const result = await auditService.queryLogs({
        sessionId: session_id,
        actorUid: actor_uid,
        eventType: event_type,
        action,
        limit: limit ? parseInt(limit, 10) : 50,
        offset: offset ? parseInt(offset, 10) : 0,
      });

      return successResponse(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/manager/audit-logs/:id
   * Retrieves a single audit log entry by ID
   */
  async getAuditLogById(req, res, next) {
    try {
      const log = await auditService.getLogById(req.params.id);
      if (!log) {
        return errorResponse(res, 'Audit log record not found', 404, 'LOG_NOT_FOUND');
      }
      return successResponse(res, log, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/manager/security-alerts
   * Retrieves security incident alerts with severity, status, and session filtering
   */
  async getSecurityAlerts(req, res, next) {
    try {
      const { severity, is_resolved, session_id, limit, offset } = req.query;

      const alerts = await anomalyService.getAlerts({
        severity,
        isResolved: is_resolved,
        sessionId: session_id,
        limit: limit ? parseInt(limit, 10) : 50,
        offset: offset ? parseInt(offset, 10) : 0,
      });

      return successResponse(res, alerts, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/manager/security-alerts/summary
   * Returns security alerts KPI count summary for executive overview
   */
  async getSecurityAlertsSummary(req, res, next) {
    try {
      const summary = await anomalyService.getAlertsSummary();
      return successResponse(res, summary, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/manager/alerts/:id/resolve
   * Resolves an overview security alert (audit-log based)
   */
  async resolveOverviewAlert(req, res, next) {
    try {
      const result = await managerService.resolveAlert(req.params.id, {
        notes: (req.body || {}).notes,
        actorUid: req.user.uid,
        actorRole: req.user.role,
      });
      return successResponse(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/v1/manager/security-alerts/:id/resolve
   * Resolves or acknowledges a security anomaly alert
   */
  async resolveSecurityAlert(req, res, next) {
    try {
      const alertId = req.params.id;
      const { resolution_notes } = req.body || {};
      const managerUid = req.user.uid;

      const updated = await anomalyService.resolveAlert({
        alertId,
        managerUid,
        resolutionNotes: resolution_notes,
      });

      if (!updated) {
        return errorResponse(res, 'Security alert not found', 404, 'ALERT_NOT_FOUND');
      }

      return successResponse(res, updated, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/manager/staff
   */
  async getStaffList(req, res, next) {
    try {
      const staff = await managerService.getStaffList();
      return successResponse(res, staff, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/manager/staff
   */
  async updateStaffAccess(req, res, next) {
    try {
      return successResponse(res, await managerService.updateStaffAccess(req.params.id, req.body || {}, req.user?.uid));
    } catch (error) {
      next(error);
    }
  }

  async createStaff(req, res, next) {
    try {
      const { name, email, password, role } = req.body || {};
      const created = await managerService.createStaff({
        name,
        email,
        password,
        role,
        createdBy: req.user.uid,
      });
      return successResponse(res, created, 201);
    } catch (error) {
      if (error.statusCode) {
        return errorResponse(res, error.message, error.statusCode);
      }
      next(error);
    }
  }

  /**
   * PATCH /api/v1/manager/staff/:id/toggle
   */
  async toggleStaffStatus(req, res, next) {
    try {
      const staffId = req.params.id;
      const updated = await managerService.toggleStaffStatus(staffId, req.user?.uid);
      return successResponse(res, updated, 200);
    } catch (error) {
      if (error.statusCode) {
        return errorResponse(res, error.message, error.statusCode);
      }
      next(error);
    }
  }

  /**
   * DELETE /api/v1/manager/staff/:id
   */
  async deleteStaff(req, res, next) {
    try {
      const staffId = req.params.id;
      const result = await managerService.deleteStaff(staffId, req.user?.uid);
      return successResponse(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/manager/stations
   */
  async createStation(req, res, next) {
    try {
      const station = await managerService.createStation(req.body || {});
      return successResponse(res, station, 201);
    } catch (error) {
      next(error);
    }
  }

  async getStations(req, res, next) {
    try {
      const stations = await managerService.getStations();
      return successResponse(res, stations, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/v1/manager/stations/:id (ADMIN)
   */
  async deleteStation(req, res, next) {
    try {
      const result = await managerService.deleteStation({
        stationId: req.params.id, actorUid: req.user.uid, actorRole: req.user.role,
      });
      return successResponse(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/manager/stations/toggle
   */
  async toggleStation(req, res, next) {
    try {
      const { station_id, stationId, enabled, is_locked, isLocked } = req.body || {};
      const id = station_id || stationId;
      if (!id) {
        return errorResponse(res, 'station_id is required', 400);
      }
      const updated = await managerService.toggleStation({
        stationId: id,
        enabled,
        isLocked: is_locked !== undefined ? is_locked : isLocked,
      });
      return successResponse(res, updated, 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ManagerController();
