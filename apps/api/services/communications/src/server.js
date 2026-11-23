import { createApp } from './app.js';
import { config } from './config/env.js';
import { sequelize } from './config/database.js';
import { connectMessaging, closeMessaging, COMMUNICATIONS_QUEUE } from './config/messaging.js';
import { CommunicationsPublisher } from './events/communications.publisher.js';
import { CommunicationsConsumer } from './consumers/communications.consumer.js';
import { logger } from '@vyapaar/shared';

let outboxInterval = null;

async function bootstrap() {
  try {
    await sequelize.authenticate();
    logger.info('[Communications] Connected to database');

    const { channel } = await connectMessaging();

    if (channel) {
      await channel.consume(COMMUNICATIONS_QUEUE, async (msg) => {
        if (!msg) return;
        try {
          const content = JSON.parse(msg.content.toString());
          const success = await CommunicationsConsumer.handleInboundEvent(content);
          if (success) {
            channel.ack(msg);
          } else {
            channel.nack(msg, false, false); // Route to DLQ
          }
        } catch (err) {
          logger.error('[Consumer] Uncaught consumer error:', err);
          channel.nack(msg, false, false);
        }
      });
      logger.info('[Consumer] Consumer listening on', COMMUNICATIONS_QUEUE);
    }

    outboxInterval = setInterval(async () => {
      try {
        await CommunicationsPublisher.publishPendingOutbox();
      } catch (err) {
        logger.error('[Outbox] Error publishing outbox records:', err);
      }
    }, 2000);

    const app = createApp();
    const server = app.listen(config.port, () => {
      logger.info(`[Communications] Service running on http://localhost:${config.port}`);
    });

    const shutdown = async () => {
      logger.info('[Communications] Shutting down gracefully...');
      if (outboxInterval) clearInterval(outboxInterval);
      await closeMessaging();
      await sequelize.close();
      server.close(() => {
        logger.info('[Communications] Closed HTTP server');
        process.exit(0);
      });
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (err) {
    logger.error('[Communications] Bootstrap fatal error:', err);
    process.exit(1);
  }
}

if (process.argv[1] && process.argv[1].endsWith('server.js')) {
  bootstrap();
}
