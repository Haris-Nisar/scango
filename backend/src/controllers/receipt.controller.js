const receiptService = require('../services/receipt.service');
const { successResponse } = require('../utils/apiResponse');

/**
 * Controller for QR Receipt operations
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14.5 & 19
 */
class ReceiptController {
  /**
   * GET /api/v1/receipts/:sessionId
   * Retrieves or auto-generates signed QR receipt for a paid session
   */
  async getReceipt(req, res, next) {
    try {
      const { sessionId } = req.params;
      const result = await receiptService.getReceipt(sessionId, req.user);
      return successResponse(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/receipts/generate
   * Generates cryptographic QR receipt for a paid session
   */
  async generateReceipt(req, res, next) {
    try {
      const { session_id } = req.body;
      const result = await receiptService.generateReceipt(session_id, req.user);
      return successResponse(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/receipts/verify
   * Cryptographic verification of raw QR payload signature
   */
  async verifyReceipt(req, res, next) {
    try {
      const { raw_qr_payload } = req.body;
      const result = receiptService.verifyReceipt(raw_qr_payload);
      return successResponse(res, result, 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ReceiptController();
