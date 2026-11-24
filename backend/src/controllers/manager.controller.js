const managerService = require('../services/manager.service');
const { successResponse } = require('../utils/apiResponse');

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
}

module.exports = new ManagerController();
