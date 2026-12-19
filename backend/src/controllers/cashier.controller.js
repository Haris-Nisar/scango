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

  /** POST /api/v1/cashier/flag-session - hold a session over a discrepancy */
  async flagSession(req, res, next) {
    try {
      const { session_id, reason } = req.body || {};
      return successResponse(res, await cashierService.flagSession({
        sessionId: session_id, reason, cashierUid: req.user.uid, cashierRole: req.user.role,
      }), 200);
    } catch (error) {
      next(error);
    }
  }

  /** POST /api/v1/cashier/release-hold */
  async releaseHold(req, res, next) {
    try {
      const { session_id } = req.body || {};
      return successResponse(res, await cashierService.releaseHold({
        sessionId: session_id, cashierUid: req.user.uid, cashierRole: req.user.role,
      }), 200);
    } catch (error) {
      next(error);
    }
  }

  /** GET /api/v1/cashier/verified-payments - today's payments settled by this cashier */
  async verifiedPayments(req, res, next) {
    try {
      return successResponse(res, await cashierService.verifiedPaymentsToday({ cashierUid: req.user.uid }), 200);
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
      const { session_id, sessionId, otp_code, cash_otp, cash_received, cashReceived } = req.body;
      const effectiveSessionId = session_id || sessionId;
      const effectiveOtp = otp_code || cash_otp;
      const effectiveCash = cash_received !== undefined ? cash_received : cashReceived;

      const cashierUid = req.user.uid;
      const cashierRole = req.user.role;

      const result = await cashierService.verifyPayment({
        sessionId: effectiveSessionId,
        otpCode: effectiveOtp,
        paymentMethod: req.body.payment_method,
        cashReceived: effectiveCash,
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
