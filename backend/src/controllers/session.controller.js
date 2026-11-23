/**
 * Shopping Session Controller
 * Handles HTTP requests for session lifecycle operations.
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 12.3 & docs/PRD.md Section 7
 */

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

      const customerName = (req.user && (req.user.fullName || req.user.name)) || 'Valued Shopper';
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
}

module.exports = new SessionController();
