import { createApp } from './app.js';
import { config } from './config/env.js';
import { runMigrations } from './config/migrate.js';
import { logger } from '@vyapaar/shared';
import { startNotificationsConsumer } from './consumers/notifications.consumer.js';
import { processOutboxBatch } from './events/notifications.publisher.js';

async function bootstrap() {
  await runMigrations();

  const app = createApp();

  const server = app.listen(config.port, () => {
    logger.info(`[Notifications] Service running on http://localhost:${config.port}`);
  });

  await startNotificationsConsumer().catch((err) => {
    logger.warn(`[Notifications Consumer] Consumer failed to start: ${err.message}`);
  });

  const outboxInterval = setInterval(() => {
    processOutboxBatch(20).catch(() => {});
  }, 5000);

  const shutdown = () => {
    clearInterval(outboxInterval);
    server.close(() => {
      logger.info('[Notifications] Service stopped.');
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

if (process.env.NODE_ENV !== 'test') {
  bootstrap().catch((err) => {
    logger.error(`[Notifications] Bootstrap failure: ${err.message}`);
    process.exit(1);
  });
}
