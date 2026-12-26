import { OutboxEvent } from '../models/index.js';
import { getChannel, TOPIC_EXCHANGE } from '../config/messaging.js';
import { logger, publishWithConfirm } from '@vyapaar/shared';

export class CollectionsPublisher {
  static async publishOutboxEvents(limit = 20) {
    const channel = getChannel();
    if (!channel) return 0;

    const pending = await OutboxEvent.findAll({
      where: {
        status: 'pending',
        aggregate_type: ['collection', 'collections', 'dunning', 'reminder', 'promise_to_pay', 'escalation']
      },
      limit,
      order: [['created_at', 'ASC']]
    });

    let publishedCount = 0;

    for (const event of pending) {
      try {
        const payload = event.payload;
        const routingKey = event.routing_key || payload.type;
        const buffer = Buffer.from(JSON.stringify(payload));

        await publishWithConfirm(channel, TOPIC_EXCHANGE, routingKey, buffer, {
          persistent: true,
          contentType: 'application/json',
          headers: {
            'x-correlation-id': payload.correlationId || event.id
          }
        });

        event.status = 'published';
        await event.save();
        publishedCount++;
      } catch (err) {
        event.attempts += 1;
        event.last_error = err.message;
        if (event.attempts >= 5) {
          event.status = 'failed';
        }
        await event.save();
        logger.error(`[OutboxPublisher] Failed to publish event ${event.id}:`, err);
      }
    }

    return publishedCount;
  }
}
