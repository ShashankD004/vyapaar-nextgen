import { createLogger } from '@vyapaar/shared';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { sequelize } from './models/index.js';
import { connectMessaging, closeMessaging } from './config/messaging.js';
import { startSubscriptionConsumer } from './consumers/subscription.consumer.js';
import { flushOutboxBatch } from './events/subscription.publisher.js';

const logger = createLogger('subscriptions-service');

async function start() {
  await sequelize.authenticate();
  await connectMessaging();
  await startSubscriptionConsumer();

  const outboxTimer = setInterval(() => {
    flushOutboxBatch().catch(() => {});
  }, 5000);

  const app = createApp();
  const server = app.listen(env.port, () => {
    logger.info({ port: env.port }, 'Subscriptions microservice listening');
  });

  const shutdown = async () => {
    clearInterval(outboxTimer);
    server.close();
    await closeMessaging();
    await sequelize.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  logger.error({ err: err.message }, 'Failed to start subscriptions microservice');
  process.exit(1);
});
