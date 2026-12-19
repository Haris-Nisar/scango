const paymentService = require('../services/payment.service');
const sandboxPaymentAdapter = require('../services/sandboxPaymentAdapter');
const { successResponse } = require('../utils/apiResponse');

/**
 * Controller handling online mobile wallet payments (JazzCash / EasyPaisa)
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14
 */
class PaymentController {
  /**
   * POST /api/v1/payments/online/initiate
   * Customer initiates direct debit payment
   */
  async initiatePayment(req, res, next) {
    try {
      const { session_id, gateway, mobile_number, cnic_last4 } = req.body;
      const customerUid = req.user.uid;

      const result = await paymentService.initiateOnlinePayment({
        sessionId: session_id,
        customerUid,
        gateway,
        mobileNumber: mobile_number,
        cnicLast4: cnic_last4,
      });

      if (result.mode === 'sandbox') {
        // Sandbox gateway: settle through the same signed-IPN handler a real gateway would call.
        const outcome = sandboxPaymentAdapter.evaluateMagicNumber(mobile_number);
        const settled = await sandboxPaymentAdapter.simulateWebhookCallback({
          transactionId: result.transaction_id,
          outcome,
        });
        result.status = settled.is_success ? 'SUCCESS' : 'FAILED';
        result.error_message = settled.error_message;
        result.instructions = 'Sandbox payment: simulated gateway, no real money was charged.';
      }

      return successResponse(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/payments/online/webhook
   * Public IPN endpoint receiving merchant gateway confirmation
   */
  async handleWebhook(req, res, next) {
    try {
      // Merge body and headers in case signature was passed in header
      const webhookPayload = {
        ...req.body,
        signature: req.body.signature || req.headers['x-secure-hash'] || req.headers['x-signature'],
      };

      const result = await paymentService.processPaymentWebhook(webhookPayload);

      return successResponse(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/payments/status/:transaction_id
   * Queries payment status
   */
  async getPaymentStatus(req, res, next) {
    try {
      const { transaction_id } = req.params;
      const result = await paymentService.getPaymentStatus(transaction_id, req.user);

      return successResponse(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/payments/sandbox/simulate-callback
   * Academic simulation endpoint for triggering IPN callbacks with signed HMAC
   */
  async simulateSandboxCallback(req, res, next) {
    try {
      const { transaction_id, outcome, gateway_ref } = req.body;
      const result = await sandboxPaymentAdapter.simulateWebhookCallback({
        transactionId: transaction_id,
        outcome,
        gatewayRef: gateway_ref,
      });

      return successResponse(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/payments/sandbox/instant-pay
   * One-step atomic initiation and settlement for academic demonstrations
   */
  async instantSandboxPay(req, res, next) {
    try {
      const { session_id, gateway, mobile_number, outcome } = req.body;
      const customerUid = req.user.uid;

      const result = await sandboxPaymentAdapter.instantPay({
        sessionId: session_id,
        customerUid,
        gateway,
        mobileNumber: mobile_number,
        outcome,
      });

      return successResponse(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/payments/cash/request-otp
   * Customer generates 10-minute Cash OTP for cashier counter settlement
   * Reference: docs/FEATURE_TICKETS.md SG-033
   */
  async requestCashOtp(req, res, next) {
    try {
      const { session_id } = req.body;
      const customerUid = req.user.uid;

      const result = await paymentService.requestCashOtp({
        sessionId: session_id,
        customerUid,
      });

      return successResponse(res, result, 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new PaymentController();
