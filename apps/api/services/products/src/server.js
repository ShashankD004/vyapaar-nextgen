import { logger } from '@vyapaar/shared';
import { createApp } from './app.js';
import { sequelize } from './config/database.js';
import { config } from './config/env.js';
import { closeRabbitMQ, connectRabbitMQ } from './config/messaging.js';
import { closeRedis, getRedisClient } from './config/redis.js';
import { seedSystemDefaults } from './config/seed-fn.js';
import { setupOrganizationEventConsumer } from './consumers/organization.consumer.js';
import { productPublisher } from './events/product.publisher.js';
import './models/index.js';

let server;
let outboxInterval;

async function startServer() {
  try {
    await sequelize.authenticate();
    logger.info('PostgreSQL database connection established for Products Service');

    if (config.isTest) {
      await sequelize.sync();
    }

    await seedSystemDefaults().catch((err) => {
      logger.warn({ err: err.message }, 'Deferred system defaults seed until migrations run');
    });

    getRedisClient();

    await connectRabbitMQ();
    await setupOrganizationEventConsumer();

    outboxInterval = setInterval(() => {
      productPublisher.flushPendingOutbox().catch(() => {});
    }, 30000);

    const app = createApp();
    server = app.listen(config.port, () => {
      logger.info(`Vyapaar Products Service running on port ${config.port}`);
    });
  } catch (err) {
    logger.error({ err }, 'Failed to start Products Service');
    process.exit(1);
  }
}

async function shutdown() {
  logger.info('Shutting down Products Service cleanly...');
  if (outboxInterval) clearInterval(outboxInterval);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await closeRabbitMQ();
  await closeRedis();
  await sequelize.close();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

startServer();
