import { logger } from '@vyapaar/shared';
import { createApp } from './app.js';
import { sequelize } from './config/database.js';
import { config } from './config/env.js';
import { closeRabbitMQ, getRabbitMQChannel } from './config/messaging.js';
import { closeRedis, getRedisClient } from './config/redis.js';
import { setupCreditNoteEventConsumer } from './consumers/credit-note.consumer.js';
import { creditNotePublisher } from './events/credit-note.publisher.js';
import './models/index.js';

let server;
let outboxInterval;

async function startServer() {
  try {
    await sequelize.authenticate();
    logger.info('PostgreSQL database connection established for Credit Notes Service');

    if (config.isTest) {
      await sequelize.sync();
    }

    getRedisClient();
    await getRabbitMQChannel();
    await setupCreditNoteEventConsumer();

    outboxInterval = setInterval(() => {
      creditNotePublisher.flushPendingOutbox().catch(() => {});
    }, 30000);

    const app = createApp();
    server = app.listen(config.port, () => {
      logger.info(`Vyapaar Credit Notes Service running on port ${config.port}`);
    });
  } catch (err) {
    logger.error({ err }, 'Failed to start Credit Notes Service');
    process.exit(1);
  }
}

async function shutdown() {
  logger.info('Shutting down Credit Notes Service cleanly...');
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
