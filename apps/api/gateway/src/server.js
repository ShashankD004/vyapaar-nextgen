import { createApp } from './app.js';
import { config } from './config/index.js';
import { Logger } from '@vyapaar/shared';

const logger = new Logger({ service: 'api-gateway' });
const app = createApp();

const server = app.listen(config.port, () => {
  logger.info(`Vyapaar NextGEN API Gateway started successfully`, {
    port: config.port,
    environment: config.env,
    healthEndpoint: `http://localhost:${config.port}/health`
  });
});

// Graceful shutdown handling
function handleShutdown(signal) {
  logger.info(`Received ${signal}. Initiating graceful shutdown...`);
  server.close(() => {
    logger.info('API Gateway HTTP server closed. Process terminating cleanly.');
    process.exit(0);
  });

  // Force shutdown after timeout
  setTimeout(() => {
    logger.error('Forced shutdown timeout reached. Terminating process.');
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection detected', reason instanceof Error ? reason : new Error(String(reason)));
});

process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception detected, shutting down', err);
  process.exit(1);
});

export { server };

