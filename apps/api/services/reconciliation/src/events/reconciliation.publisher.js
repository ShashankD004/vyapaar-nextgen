import { OutboxEvent } from '../models/index.js';
import { getChannel, TOPIC_EXCHANGE } from '../config/messaging.js';
import { logger, publishWithConfirm } from '@vyapaar/shared';

export class ReconciliationPublisher {
  static async publishOutboxEvents(limit = 20) {
    const channel = getChannel();
    if (!channel) return 0;

    const pending = await OutboxEvent.findAll({
      where: {
        status: 'pending',
        aggregate_type: ['reconciliation', 'bank_statement', 'bank_transaction', 'bank_account']
      },
      limit,
      order: [['created_at', 'ASC']]
    });

    let publishedCount = 0;

    for (const event of pending) {
      try {
        const payload = event.payload;
        const routingKey = event.event_type;
        const buffer = Buffer.from(JSON.stringify(payload));

        await publishWithConfirm(channel, TOPIC_EXCHANGE, routingKey, buffer, {
          persistent: true,
          contentType: 'application/json',
          headers: {
            'x-correlation-id': payload.correlationId || event.id
          }
        });

        event.status = 'published';
        event.published_at = new Date();
        await event.save();
        publishedCount++;
      } catch (err) {
        event.retry_count += 1;
        event.error = err.message;
        if (event.retry_count >= 5) {
          event.status = 'failed';
        }
        await event.save();
        logger.error(`[OutboxPublisher] Failed to publish event ${event.id}:`, err);
      }
    }

    return publishedCount;
  }
}
