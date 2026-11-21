const logger = require('../config/logger');
const { errorResponse } = require('../utils/apiResponse');

const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const errorCode = err.code || 'INTERNAL_SERVER_ERROR';
  const message = err.message || 'An unexpected error occurred on the server.';

  logger.error(`${req.method} ${req.originalUrl} - ${statusCode} - ${message}`);

  if (process.env.NODE_ENV === 'development' && err.stack) {
    logger.debug(err.stack);
  }

  return errorResponse(res, message, statusCode, errorCode, err.details || null);
};

const notFoundHandler = (req, res, next) => {
  return errorResponse(
    res,
    `Route ${req.method} ${req.originalUrl} not found`,
    404,
    'RESOURCE_NOT_FOUND'
  );
};

module.exports = {
  errorHandler,
  notFoundHandler,
};
