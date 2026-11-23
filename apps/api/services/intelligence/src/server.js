import { createApp } from './app.js';
import { config } from './config/env.js';
import { runMigrations } from './config/migrate.js';
import { logger } from '@vyapaar/shared';
import { startIntelligenceConsumer } from './consumers/intelligence.consumer.js';
import { processOutboxBatch } from './events/intelligence.publisher.js';

async function bootstrap() {
  await runMigrations();

  const app = createApp();

  const server = app.listen(config.port, () => {
    logger.info(`[Intelligence] Service running on http://localhost:${config.port}`);
  });

  // Start background AMQP consumer
  await startIntelligenceConsumer().catch((err) => {
    logger.warn(`[AMQP Consumer] Background consumer failed to start: ${err.message}`);
  });

  // Outbox background publisher interval
  const outboxInterval = setInterval(() => {
    processOutboxBatch(20).catch(() => {});
  }, 5000);

  const shutdown = () => {
    clearInterval(outboxInterval);
    server.close(() => {
      logger.info('[Intelligence] Service stopped.');
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

if (process.env.NODE_ENV !== 'test') {
  bootstrap().catch((err) => {
    logger.error(`[Intelligence] Bootstrap failure: ${err.message}`);
    process.exit(1);
  });
}
