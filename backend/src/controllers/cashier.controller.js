const cashierService = require('../services/cashier.service');
const { successResponse } = require('../utils/apiResponse');

/**
 * Cashier Workstation Controller
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14.4
 */
class CashierController {
  /**
   * GET /api/v1/cashier/lookup/:query
   * Look up shopping session by Session ID, Cashier ID, or reference
   */
  async lookupSession(req, res, next) {
    try {
      const { query } = req.params;
      const session = await cashierService.lookupSession(query);
      return successResponse(res, { session }, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/cashier/verify-payment
   * Cashier verifies session ID, OTP code, and confirms physical cash received
   */
  async verifyPayment(req, res, next) {
    try {
      const { session_id, otp_code, cash_received } = req.body;
      const cashierUid = req.user.uid;
      const cashierRole = req.user.role;

      const result = await cashierService.verifyPayment({
        sessionId: session_id,
        otpCode: otp_code,
        cashReceived: cash_received,
        cashierUid,
        cashierRole,
      });

      return successResponse(res, result, 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new CashierController();
