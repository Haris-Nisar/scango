const express = require('express');
const router = express.Router();
const { successResponse } = require('../utils/apiResponse');

/**
 * @route   GET /api/v1/health
 * @desc    System health check & telemetry
 * @access  Public
 */
router.get('/', (req, res) => {
  const healthData = {
    service: 'Scan&Go API Gateway',
    status: 'healthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0',
  };

  return successResponse(res, healthData, 200);
});

module.exports = router;
