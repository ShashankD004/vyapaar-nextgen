import { createApp, logger } from './app.js';
import { config } from './config/env.js';
import { sequelize } from './config/database.js';
import { closeRabbitMQ } from './config/messaging.js';

const app = createApp();

let server;

async function startServer() {
  try {
    await sequelize.authenticate();
    logger.info({ database: config.databaseUrl }, 'Connected to Organizations Service database');

    server = app.listen(config.port, () => {
      logger.info(
        {
          port: config.port,
          environment: config.env,
          service: config.serviceName,
          endpoints: {
            health: `http://localhost:${config.port}/health`,
            api: `http://localhost:${config.port}/api/v1/organizations`,
            docs: `http://localhost:${config.port}/api/v1/organizations/docs`
          }
        },
        `Organizations Service started successfully on port ${config.port}`
      );
    });
  } catch (err) {
    logger.fatal({ err }, 'Failed to start Organizations Service');
    process.exit(1);
  }
}

function handleShutdown(signal) {
  logger.info({ signal }, `Received ${signal}. Shutting down Organizations Service...`);

  if (server) {
    server.close(async () => {
      logger.info('HTTP server closed');
      try {
        await closeRabbitMQ();
        await sequelize.close();
        logger.info('Database and RabbitMQ connections closed');
      } catch (err) {
        logger.error({ err }, 'Error during graceful shutdown');
      }
      process.exit(0);
    });
  } else {
    process.exit(0);
  }

  setTimeout(() => {
    logger.error('Forced shutdown timeout reached');
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error(
    { reason: reason instanceof Error ? reason.message : reason },
    'Unhandled Promise Rejection'
  );
});

process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'Uncaught Exception in Organizations Service');
  process.exit(1);
});

startServer();

export { server, app };

