import { logger } from '@vyapaar/shared';
import { createApp } from './app.js';
import { sequelize } from './config/database.js';
import { config } from './config/env.js';
import { closeRabbitMQ, getRabbitMQChannel } from './config/messaging.js';
import { closeRedis, getRedisClient } from './config/redis.js';
import { exportJobQueue } from './queues/export.queue.js';
import './models/index.js';

let server;

async function startServer() {
  try {
    await sequelize.authenticate();
    logger.info('PostgreSQL database connection established for Exports Service');

    if (config.isTest) {
      await sequelize.sync();
    }

    getRedisClient();
    await getRabbitMQChannel();

    const app = createApp();
    server = app.listen(config.port, () => {
      logger.info(`Vyapaar Exports Service running on port ${config.port}`);
    });
  } catch (err) {
    logger.error({ err }, 'Failed to start Exports Service');
    process.exit(1);
  }
}

async function shutdown() {
  logger.info('Shutting down Exports Service cleanly...');
  await exportJobQueue.shutdown();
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
