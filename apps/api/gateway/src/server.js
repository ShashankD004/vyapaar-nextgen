import { createApp } from './app.js';
import { config } from './config/index.js';
import { logger } from './middleware/request-logger.js';

const app = createApp();

const server = app.listen(config.port, () => {
  logger.info({
    port: config.port,
    environment: config.env,
    endpoints: {
      health: `http://localhost:${config.port}/health`,
      readiness: `http://localhost:${config.port}/ready`,
      apiV1: `http://localhost:${config.port}/api/v1`,
      docs: `http://localhost:${config.port}/api/v1/docs`
    }
  }, `Vyapaar NextGEN API Gateway listening on port ${config.port}`);
});

/**
 * Gracefully shuts down the HTTP server and flushes pending resources.
 * @param {string} signal
 */
export function gracefulShutdown(signal) {
  logger.info({ signal }, `Received ${signal}. Initiating graceful shutdown...`);

  server.close((err) => {
    if (err) {
      logger.error({ err }, 'Error during server close');
      process.exit(1);
    }
    logger.info('HTTP server closed successfully. Process exiting.');
    process.exit(0);
  });

  // Force shutdown if connections do not close within 10 seconds
  setTimeout(() => {
    logger.error('Forced shutdown timeout reached. Terminating process.');
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error({ reason: reason instanceof Error ? reason.message : reason }, 'Unhandled Promise Rejection');
});

process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'Uncaught Exception detected, shutting down immediately');
  process.exit(1);
});

export { server, app };
