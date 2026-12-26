import { createApp } from './app.js';
import { config } from './config/env.js';
import { sequelize } from './config/database.js';
import { connectRabbitMQ, getRabbitMQChannel } from './config/messaging.js';
import { startPaymentConsumer } from './consumers/payment.consumer.js';
import { paymentEventPublisher } from './events/payment.publisher.js';
import { runMigrations } from './config/migrate.js';
import { logger } from '@vyapaar/shared';

const app = createApp();

async function startServer() {
  try {
    if (!config.isTest) {
      await runMigrations();
      await connectRabbitMQ();
      await startPaymentConsumer();
    } else {
      await sequelize.sync();
    }

    const server = app.listen(config.port, () => {
      logger.info(`Payments Service listening on port ${config.port} [env=${config.env}]`);
    });

    const outboxTimer = !config.isTest
      ? setInterval(async () => {
          try {
            if (!getRabbitMQChannel()) {
              const ch = await connectRabbitMQ();
              if (ch) {
                await startPaymentConsumer();
              }
            }
            await paymentEventPublisher.dispatchPendingOutboxEvents();
          } catch (err) {
            logger.warn(`Outbox retry loop error: ${err.message}`);
          }
        }, 5000)
      : null;

    const shutdown = async (signal) => {
      logger.info(`Received ${signal}. Shutting down Payments Service...`);
      if (outboxTimer) clearInterval(outboxTimer);
      server.close(async () => {
        await sequelize.close();
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    logger.error('Failed to start Payments Service:', err);
    process.exit(1);
  }
}

if (process.env.NODE_ENV !== 'test' && !process.env.VITEST) {
  startServer();
}
