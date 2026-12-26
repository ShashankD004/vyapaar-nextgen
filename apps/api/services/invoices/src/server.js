import { logger } from '@vyapaar/shared';
import { createApp } from './app.js';
import { sequelize } from './config/database.js';
import { config } from './config/env.js';
import { closeRabbitMQ, connectRabbitMQ, getRabbitMQChannel } from './config/messaging.js';
import { closeRedis, getRedisClient } from './config/redis.js';
import { setupInvoiceEventConsumer } from './consumers/invoice.consumer.js';
import { invoicePublisher } from './events/invoice.publisher.js';
import './models/index.js';

let server;
let outboxInterval;

async function startServer() {
  try {
    await sequelize.authenticate();
    logger.info('PostgreSQL database connection established for Invoices Service');

    if (config.isTest) {
      await sequelize.sync();
    }

    getRedisClient();

    await connectRabbitMQ();
    await setupInvoiceEventConsumer();

    outboxInterval = setInterval(async () => {
      try {
        if (!getRabbitMQChannel()) {
          const ch = await connectRabbitMQ();
          if (ch) {
            await setupInvoiceEventConsumer();
          }
        }
        await invoicePublisher.flushPendingOutbox();
      } catch {
        // Retry on next interval
      }
    }, 5000);

    const app = createApp();
    server = app.listen(config.port, () => {
      logger.info(`Vyapaar Invoices Service running on port ${config.port}`);
    });
  } catch (err) {
    logger.error({ err }, 'Failed to start Invoices Service');
    process.exit(1);
  }
}

async function shutdown() {
  logger.info('Shutting down Invoices Service cleanly...');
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
