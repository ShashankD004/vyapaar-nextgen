import { createApp } from './app.js';
import { config } from './config/env.js';
import { sequelize } from './config/database.js';
import { connectMessaging, closeMessaging, COLLECTIONS_QUEUE } from './config/messaging.js';
import { CollectionsPublisher } from './events/collections.publisher.js';
import { CollectionsConsumer } from './consumers/collections.consumer.js';
import { PromiseService } from './services/promise.service.js';
import { logger } from '@vyapaar/shared';

let outboxInterval = null;
let promiseEvalInterval = null;

async function bootstrap() {
  try {
    await sequelize.authenticate();
    logger.info('[Collections Service] Database connection verified');

    if (!config.isTest) {
      const { channel } = await connectMessaging();

      // Start Outbox publisher polling every 3 seconds
      outboxInterval = setInterval(async () => {
        try {
          await CollectionsPublisher.publishOutboxEvents();
        } catch (err) {
          logger.error('[OutboxInterval] Error publishing events:', err.message);
        }
      }, 3000);

      // Start periodic past-due promise evaluator (every 60 seconds)
      promiseEvalInterval = setInterval(async () => {
        try {
          await PromiseService.evaluatePendingPromises();
        } catch (err) {
          logger.error('[PromiseEvalInterval] Error evaluating promises:', err.message);
        }
      }, 60000);

      // Consume inbound events
      if (channel) {
        channel.consume(COLLECTIONS_QUEUE, async (msg) => {
          if (!msg) return;
          try {
            const rawContent = msg.content.toString();
            const event = JSON.parse(rawContent);
            await CollectionsConsumer.handleInboundEvent(event);
            channel.ack(msg);
          } catch (err) {
            logger.error('[Collections Consumer] Error handling message:', err);
            channel.nack(msg, false, false);
          }
        });
        logger.info(`[Collections Consumer] Inbound consumer listening on ${COLLECTIONS_QUEUE}`);
      }
    }

    const app = createApp();
    const server = app.listen(config.port, () => {
      logger.info(`[Collections Service] Running on port ${config.port} (${config.env})`);
    });

    const shutdown = async (signal) => {
      logger.info(`[Collections Service] ${signal} received, gracefully shutting down...`);
      if (outboxInterval) clearInterval(outboxInterval);
      if (promiseEvalInterval) clearInterval(promiseEvalInterval);
      server.close(async () => {
        await closeMessaging();
        await sequelize.close();
        logger.info('[Collections Service] Shutdown complete');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    logger.error('[Collections Service] Fatal startup error:', err);
    process.exit(1);
  }
}

if (process.env.NODE_ENV !== 'test') {
  bootstrap();
}
