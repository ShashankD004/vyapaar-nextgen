import { createApp, logger } from './app.js';
import { config } from './config/env.js';
import { sequelize } from './config/database.js';
import { connectRabbitMQ, closeRabbitMQ } from './config/messaging.js';
import { closeRedis, getRedisClient } from './config/redis.js';
import { setupOrganizationEventConsumer } from './consumers/organization.consumer.js';

const app = createApp();

let server;

async function startServer() {
  try {
    await sequelize.authenticate();
    logger.info({ database: config.databaseUrl }, 'Connected to Customers Service database');

    if (!config.isTest) {
      getRedisClient();
      try {
        await connectRabbitMQ();
        await setupOrganizationEventConsumer();
      } catch (messagingErr) {
        logger.warn({ err: messagingErr.message }, 'Proceeding without active RabbitMQ connection');
      }
    }

    server = app.listen(config.port, () => {
      logger.info(
        {
          port: config.port,
          environment: config.env,
          service: config.serviceName,
          endpoints: {
            health: `http://localhost:${config.port}/health`,
            api: `http://localhost:${config.port}/api/v1/customers`,
            docs: `http://localhost:${config.port}/api/v1/customers/docs`
          }
        },
        `Customers Service started successfully on port ${config.port}`
      );
    });
  } catch (err) {
    logger.fatal({ err }, 'Failed to start Customers Service');
    process.exit(1);
  }
}

function handleShutdown(signal) {
  logger.info({ signal }, `Received ${signal}. Shutting down Customers Service...`);

  if (server) {
    server.close(async () => {
      logger.info('HTTP server closed');
      try {
        closeRedis();
        await closeRabbitMQ();
        await sequelize.close();
        logger.info('Database, Redis, and RabbitMQ connections closed');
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

startServer();
