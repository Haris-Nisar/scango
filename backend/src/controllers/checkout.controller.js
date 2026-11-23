/**
 * Checkout Controller (EPIC-09 / SG-028)
 * Handles cart freezing, validation, and transition to PENDING_PAYMENT.
 */

const checkoutService = require('../services/checkout.service');
const { successResponse, errorResponse } = require('../utils/apiResponse');
const logger = require('../config/logger');

class CheckoutController {
  /**
   * POST /api/v1/checkout/validate
   * Validates cart stock, freezes prices, and locks session into PENDING_PAYMENT
   */
  async validateAndFreezeCart(req, res, next) {
    try {
      const { session_id } = req.body || {};
      const customerUid = req.user && req.user.uid;
      const role = req.user && req.user.role;

      if (!customerUid) {
        return errorResponse(res, 'Unauthorized request.', 401, 'UNAUTHORIZED');
      }

      if (!session_id || String(session_id).trim() === '') {
        return errorResponse(
          res,
          'Field "session_id" is required in request body.',
          400,
          'VALIDATION_FAILED'
        );
      }

      try {
        const result = await checkoutService.validateAndFreezeCart({
          sessionId: session_id,
          customerUid,
          role,
        });

        return successResponse(res, result, 200);
      } catch (err) {
        if (err.code === 'SESSION_NOT_FOUND' || err.code === 'PRODUCT_NOT_FOUND') {
          return errorResponse(res, err.message, 404, err.code);
        }
        if (err.code === 'FORBIDDEN') {
          return errorResponse(res, err.message, 403, err.code);
        }
        if (
          err.code === 'CART_EMPTY' ||
          err.code === 'INVALID_SESSION_STATE' ||
          err.code === 'INSUFFICIENT_STOCK' ||
          err.code === 'PRODUCT_INACTIVE' ||
          err.code === 'VALIDATION_FAILED'
        ) {
          return errorResponse(res, err.message, 400, err.code, err.details);
        }
        throw err;
      }
    } catch (error) {
      logger.error(`validateAndFreezeCart error: ${error.message}`);
      next(error);
    }
  }
}

module.exports = new CheckoutController();
