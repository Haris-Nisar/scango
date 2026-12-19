const gateService = require('../services/gate.service');
const { successResponse } = require('../utils/apiResponse');

/**
 * Gate Guard Controller
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14.5
 */
class GateController {
  async recentSessions(req, res, next) {
    try {
      return successResponse(res, await gateService.recentSessions({
        arrivalsOnly: req.path === '/arrivals',
      }));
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

  /** GET /api/v1/gate/exit-logs - today's exit audit history */
  async exitLogs(req, res, next) {
    try {
      return successResponse(res, await gateService.exitAuditLogs());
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

  /**
   * POST /api/v1/gate/check-in
   * Customer scans Gate Counter QR to push receipt to Gate Officer screen
   */
  async checkIn(req, res, next) {
    try {
      const { session_id, gate_qr } = req.body || {};
      const result = await gateService.checkInAtGate({
        sessionId: session_id,
        gateQr: gate_qr,
        customerUid: req.user.uid,
      });
      return successResponse(res, result, 200);
    } catch (error) {
      if (error.statusCode) {
        return res.status(error.statusCode).json({
          success: false,
          error: { code: error.code || 'GATE_CHECK_IN_FAILED', message: error.message },
        });
      }
      next(error);
    }
  }
}

module.exports = new GateController();
