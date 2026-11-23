const paymentService = require('../services/payment.service');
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
}

module.exports = new PaymentController();
