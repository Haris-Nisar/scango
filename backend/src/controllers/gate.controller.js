const gateService = require('../services/gate.service');
const { successResponse } = require('../utils/apiResponse');

/**
 * Gate Guard Controller
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14.5
 */
class GateController {
  async recentSessions(req, res, next) {
    try {
      return successResponse(res, await gateService.recentSessions());
    } catch (error) {
      next(error);
    }
  }

  /** GET /api/v1/gate/stats?store_id= - today's gate figures computed server-side */
  async stats(req, res, next) {
    try {
      const storeId = typeof req.query.store_id === 'string' && req.query.store_id.trim()
        ? req.query.store_id.trim() : undefined;
      return successResponse(res, await gateService.todayStats({ storeId }));
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/gate/verify-receipt
   * Verifies customer's cryptographic QR receipt at store exit gate
   */
  async verifyReceipt(req, res, next) {
    try {
      const { raw_qr_payload, qr_payload } = req.body;
      const effectivePayload = raw_qr_payload || qr_payload;
      const guardUid = req.user.uid;
      const guardRole = req.user.role;

      const result = await gateService.verifyReceipt({
        rawQrPayload: effectivePayload,
        guardUid,
        guardRole,
      });

      return successResponse(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/gate/clear-exit
   * Gate Guard approves exit, burns token, and opens turnstile (SG-044)
   */
  async clearExit(req, res, next) {
    try {
      const { session_id } = req.body;
      const guardUid = req.user.uid;
      const guardRole = req.user.role;

      const result = await gateService.clearExit({
        sessionId: session_id,
        guardUid,
        guardRole,
      });

      return successResponse(res, result, 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new GateController();
