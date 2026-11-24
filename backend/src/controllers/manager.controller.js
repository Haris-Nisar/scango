const managerService = require('../services/manager.service');
const auditService = require('../services/audit.service');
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

      const metrics = await managerService.getMetrics({
        storeId,
        managerUid,
        managerRole,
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
}

module.exports = new ManagerController();
