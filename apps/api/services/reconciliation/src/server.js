import { createApp } from './app.js';
import { config } from './config/env.js';
import { sequelize } from './config/database.js';
import { connectMessaging, closeMessaging } from './config/messaging.js';
import { ReconciliationPublisher } from './events/reconciliation.publisher.js';
import { logger } from '@vyapaar/shared';

let outboxInterval = null;

async function bootstrap() {
  try {
    await sequelize.authenticate();
    logger.info('[Reconciliation Service] Database connection verified');

    if (!config.isTest) {
      await connectMessaging();

      // Start Outbox publisher polling every 3 seconds
      outboxInterval = setInterval(async () => {
        try {
          await ReconciliationPublisher.publishOutboxEvents();
        } catch (err) {
          logger.error('[OutboxInterval] Error publishing events:', err.message);
        }
      }, 3000);
    }

    const app = createApp();
    const server = app.listen(config.port, () => {
      logger.info(`[Reconciliation Service] Running on port ${config.port} (${config.env})`);
    });

    const shutdown = async (signal) => {
      logger.info(`[Reconciliation Service] ${signal} received, gracefully shutting down...`);
      if (outboxInterval) clearInterval(outboxInterval);
      server.close(async () => {
        await closeMessaging();
        await sequelize.close();
        logger.info('[Reconciliation Service] Shutdown complete');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    logger.error('[Reconciliation Service] Fatal startup error:', err);
    process.exit(1);
  }
}

if (process.env.NODE_ENV !== 'test') {
  bootstrap();
}
