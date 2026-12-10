require('dotenv').config();
const app = require('./src/app');
const logger = require('./src/config/logger');
const sessionService = require('./src/services/session.service');

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, process.env.HOST, () => {
  logger.info(`==================================================`);
  logger.info(`  Scan&Go API Gateway running on port: ${PORT}`);
  logger.info(`  Environment: ${process.env.NODE_ENV || 'development'}`);
  logger.info(`  Health check: http://localhost:${PORT}${process.env.API_PREFIX || '/api/v1'}/health`);
  logger.info(`==================================================`);
  if (process.env.NODE_ENV !== 'test') {
    sessionService.startSweeper();
  }
});

// Handle graceful shutdown
const gracefulShutdown = (signal) => {
  logger.info(`${signal} received. Initiating graceful shutdown...`);
  server.close(() => {
    logger.info('HTTP server closed. Exiting process.');
    process.exit(0);
  });

  // Force close after 10s
  setTimeout(() => {
    logger.error('Could not close connections in time, forcefully shutting down.');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

module.exports = server;
