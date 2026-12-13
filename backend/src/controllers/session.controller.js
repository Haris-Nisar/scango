/**
 * Shopping Session Controller
 * Handles HTTP requests for session lifecycle operations.
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 12.3 & docs/PRD.md Section 7
 */

const authService = require('../services/auth.service');
const sessionService = require('../services/session.service');
const { successResponse, errorResponse } = require('../utils/apiResponse');
const logger = require('../config/logger');

class SessionController {
  /**
   * POST /api/v1/sessions/start
   * Start a new shopping session for the authenticated customer
   */
  async startSession(req, res, next) {
    try {
      const customerUid = req.user && req.user.uid;
      if (!customerUid) {
        return errorResponse(
          res,
          'Unauthorized: Missing authenticated customer credentials.',
          401,
          'UNAUTHORIZED'
        );
      }

      const profile = await authService.getUserProfile(customerUid);
      const customerName = profile?.full_name || req.user.fullName || req.user.name || req.user.email?.split('@')[0] || 'Valued Shopper';
      const { store_id } = req.body || {};

      try {
        const session = await sessionService.startSession({
          customerUid,
          customerName,
          storeId: store_id,
        });

        return successResponse(
          res,
          {
            session,
            message: 'Shopping session initialized successfully.',
          },
          201
        );
      } catch (err) {
        if (err.code === 'ACTIVE_SESSION_EXISTS') {
          return errorResponse(
            res,
            err.message,
            409,
            'ACTIVE_SESSION_EXISTS',
            err.details
          );
        }
        throw err;
      }
    } catch (error) {
      logger.error(`startSession failed: ${error.message}`);
      next(error);
    }
  }

  /**
   * GET /api/v1/sessions/active
   * Retrieve currently active shopping session for authenticated customer
   */
  async getActiveSession(req, res, next) {
    try {
      const customerUid = req.user && req.user.uid;
      if (!customerUid) {
        return errorResponse(res, 'Unauthorized', 401, 'UNAUTHORIZED');
      }

      const session = await sessionService.getActiveSessionByCustomer(customerUid);
      return successResponse(res, {
        session,
        has_active_session: session !== null,
      });
    } catch (error) {
      logger.error(`getActiveSession failed: ${error.message}`);
      next(error);
    }
  }

  /**
   * GET /api/v1/sessions/:id
   * Retrieve session by ID with ownership or staff authorization check
   */
  async getSessionById(req, res, next) {
    try {
      const { id } = req.params;
      if (!id) {
        return errorResponse(res, 'Session ID parameter is required.', 400, 'VALIDATION_FAILED');
      }

      const session = await sessionService.getSessionById(id);
      if (!session) {
        return errorResponse(
          res,
          `No session found matching ID "${id}".`,
          404,
          'SESSION_NOT_FOUND',
          { session_id: id }
        );
      }

      // Authorization: Customer can only view their own session; Staff can view any session
      const user = req.user;
      if (user && user.role === 'CUSTOMER' && session.customer_uid !== user.uid) {
        return errorResponse(
          res,
          'Access forbidden: You do not have permission to view another customer\'s session.',
          403,
          'FORBIDDEN'
        );
      }

      return successResponse(res, { session });
    } catch (error) {
      logger.error(`getSessionById failed: ${error.message}`);
      next(error);
    }
  }

  /**
   * POST /api/v1/sessions/:id/cancel
   * Cancel an active or pending shopping session
   * Reference: docs/PRD.md Section 7 & docs/TECHNICAL_ARCHITECTURE.md Section 14
   */
  async cancelSession(req, res, next) {
    try {
      const { id } = req.params;
      if (!id) {
        return errorResponse(res, 'Session ID parameter is required.', 400, 'VALIDATION_FAILED');
      }

      const customerUid = req.user && req.user.uid;
      const role = req.user && req.user.role;
      if (!customerUid) {
        return errorResponse(res, 'Unauthorized: Missing user authentication context.', 401, 'UNAUTHORIZED');
      }

      const { reason } = req.body || {};

      try {
        const updatedSession = await sessionService.cancelSession({
          sessionId: id,
          customerUid,
          role,
          reason,
        });

        return successResponse(res, {
          session: updatedSession,
          message: 'Shopping session cancelled successfully.',
        });
      } catch (err) {
        if (err.status && err.code) {
          return errorResponse(res, err.message, err.status, err.code);
        }
        throw err;
      }
    } catch (error) {
      logger.error(`cancelSession failed: ${error.message}`);
      next(error);
    }
  }

  /**
   * POST /api/v1/sessions/sweep-abandoned
   * Admin / Manager endpoint to trigger inactivity sweep
   * Reference: docs/PRD.md Section 27.2 (BR-07)
   */
  async sweepAbandoned(req, res, next) {
    try {
      const thresholdMinutes = req.body.threshold_minutes
        ? parseInt(req.body.threshold_minutes, 10)
        : 90;

      if (isNaN(thresholdMinutes) || thresholdMinutes <= 0) {
        return errorResponse(
          res,
          'threshold_minutes must be a positive integer.',
          400,
          'VALIDATION_FAILED'
        );
      }

      const result = await sessionService.sweepAbandonedSessions({ thresholdMinutes });

      return successResponse(res, {
        ...result,
        message: `Inactivity sweep completed. Marked ${result.swept_count} sessions as ABANDONED.`,
      });
    } catch (error) {
      logger.error(`sweepAbandoned failed: ${error.message}`);
      next(error);
    }
  }

  /**
   * POST /api/v1/sessions/:id/items
   * Add a product item to customer's active session cart
   */
  async addItemToCart(req, res, next) {
    try {
      const { id } = req.params;
      const { barcode, quantity = 1, notes = '' } = req.body || {};
      const customerUid = req.user && req.user.uid;
      const role = req.user && req.user.role;

      if (!customerUid) {
        return errorResponse(res, 'Unauthorized', 401, 'UNAUTHORIZED');
      }

      if (!id) {
        return errorResponse(res, 'Session ID parameter is required.', 400, 'VALIDATION_FAILED');
      }

      if (!barcode || String(barcode).trim() === '') {
        return errorResponse(res, 'Barcode is required in request body.', 400, 'VALIDATION_FAILED');
      }

      try {
        const result = await sessionService.addItemToCart({
          expectedUnitPrice: req.body.expected_unit_price,
          resumeShopping: req.body?.resume_shopping === true,
          sessionId: id,
          customerUid,
          role,
          barcode,
          quantity,
          notes,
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
          err.code === 'CART_IMMUTABLE' ||
          err.code === 'PRODUCT_INACTIVE' ||
          err.code === 'INSUFFICIENT_STOCK' ||
          err.code === 'VALIDATION_FAILED'
        ) {
          return errorResponse(res, err.message, 400, err.code, err.details);
        }
        throw err;
      }
    } catch (error) {
      logger.error(`addItemToCart failed: ${error.message}`);
      next(error);
    }
  }

  /**
   * PATCH /api/v1/sessions/:id/items/:barcode
   * Update item quantity (+1, -1, specific count, or 0 to remove) in active cart
   */
  async updateItemQuantity(req, res, next) {
    try {
      const { id, barcode } = req.params;
      const { quantity, delta, notes } = req.body || {};
      const customerUid = req.user && req.user.uid;
      const role = req.user && req.user.role;

      if (!customerUid) {
        return errorResponse(res, 'Unauthorized', 401, 'UNAUTHORIZED');
      }

      if (!id || !barcode) {
        return errorResponse(
          res,
          'Session ID and Barcode path parameters are required.',
          400,
          'VALIDATION_FAILED'
        );
      }

      try {
        const result = await sessionService.updateItemQuantity({
          resumeShopping: req.body?.resume_shopping === true,
          sessionId: id,
          customerUid,
          role,
          barcode,
          quantity,
          delta,
          notes,
        });

        return successResponse(res, result, 200);
      } catch (err) {
        if (err.code === 'SESSION_NOT_FOUND' || err.code === 'ITEM_NOT_IN_CART') {
          return errorResponse(res, err.message, 404, err.code);
        }
        if (err.code === 'FORBIDDEN') {
          return errorResponse(res, err.message, 403, err.code);
        }
        if (
          err.code === 'CART_IMMUTABLE' ||
          err.code === 'INSUFFICIENT_STOCK' ||
          err.code === 'VALIDATION_FAILED'
        ) {
          return errorResponse(res, err.message, 400, err.code, err.details);
        }
        throw err;
      }
    } catch (error) {
      logger.error(`updateItemQuantity failed: ${error.message}`);
      next(error);
    }
  }

  /**
   * DELETE /api/v1/sessions/:id/items/:barcode
   * Remove item completely from cart (convenience alias)
   */
  async removeItemFromCart(req, res, next) {
    req.body = { ...(req.body || {}), quantity: 0 };
    return this.updateItemQuantity(req, res, next);
  }

  /**
   * DELETE /api/v1/sessions/:id/items
   * Clear all items from active cart (SG-027)
   */
  async clearCart(req, res, next) {
    try {
      const { id } = req.params;
      const customerUid = req.user && req.user.uid;
      const role = req.user && req.user.role;

      if (!customerUid) {
        return errorResponse(res, 'Unauthorized', 401, 'UNAUTHORIZED');
      }

      if (!id) {
        return errorResponse(res, 'Session ID parameter is required.', 400, 'VALIDATION_FAILED');
      }

      try {
        const result = await sessionService.clearCart({
          resumeShopping: req.body?.resume_shopping === true,
          sessionId: id,
          customerUid,
          role,
        });

        return successResponse(res, result, 200);
      } catch (err) {
        if (err.code === 'SESSION_NOT_FOUND') {
          return errorResponse(res, err.message, 404, err.code);
        }
        if (err.code === 'FORBIDDEN') {
          return errorResponse(res, err.message, 403, err.code);
        }
        if (err.code === 'CART_IMMUTABLE' || err.code === 'VALIDATION_FAILED') {
          return errorResponse(res, err.message, 400, err.code);
        }
        throw err;
      }
    } catch (error) {
      logger.error(`clearCart failed: ${error.message}`);
      next(error);
    }
  }

  /**
   * DELETE /api/v1/sessions/:id/history
   * Hide a shopping session from the customer's session history
   */
  async hideFromHistory(req, res, next) {
    try {
      const { id } = req.params;
      const customerUid = req.user && req.user.uid;
      if (!customerUid) {
        return errorResponse(res, 'Unauthorized', 401, 'UNAUTHORIZED');
      }
      if (!id) {
        return errorResponse(res, 'Session ID parameter is required.', 400, 'VALIDATION_FAILED');
      }
      const result = await sessionService.hideFromHistory({ sessionId: id, customerUid });
      return successResponse(res, result, 200);
    } catch (err) {
      if (err.code === 'SESSION_NOT_FOUND') {
        return errorResponse(res, err.message, 404, err.code);
      }
      if (err.code === 'FORBIDDEN') {
        return errorResponse(res, err.message, 403, err.code);
      }
      next(err);
    }
  }
}

module.exports = new SessionController();
