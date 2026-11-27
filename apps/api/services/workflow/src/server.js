import { createLogger } from '@vyapaar/shared';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { sequelize } from './models/index.js';
import { connectMessaging, closeMessaging } from './config/messaging.js';
import { startWorkflowConsumer } from './consumers/workflow.consumer.js';
import { flushOutboxBatch } from './events/workflow.publisher.js';

const logger = createLogger('workflow-service');

async function start() {
  await sequelize.authenticate();
  await connectMessaging();
  await startWorkflowConsumer();

  const outboxTimer = setInterval(() => {
    flushOutboxBatch().catch(() => {});
  }, 5000);

  const app = createApp();
  const server = app.listen(env.port, () => {
    logger.info({ port: env.port }, 'Workflow microservice listening');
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
  logger.error({ err: err.message }, 'Failed to start workflow microservice');
  process.exit(1);
});
