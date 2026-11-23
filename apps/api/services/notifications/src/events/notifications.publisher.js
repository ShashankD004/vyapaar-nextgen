import { OutboxEvent } from '../models/index.js';
import { getRabbitChannel } from '../config/messaging.js';
import { config } from '../config/env.js';
import { logger } from '@vyapaar/shared';

export async function processOutboxBatch(batchSize = 20) {
  const channel = await getRabbitChannel();
  if (!channel) {
    return 0;
  }

  const pendingEvents = await OutboxEvent.findAll({
    where: { status: 'PENDING' },
    limit: batchSize,
    order: [['created_at', 'ASC']]
  });

  if (pendingEvents.length === 0) return 0;

  for (const event of pendingEvents) {
    try {
      const routingKey = event.event_type;
      const published = channel.publish(
        config.rabbitmq.exchange,
        routingKey,
        Buffer.from(JSON.stringify(event.payload)),
        {
          persistent: true,
          contentType: 'application/json'
        }
      );

      if (published) {
        await event.update({
          status: 'PUBLISHED',
          published_at: new Date()
        });
      } else {
        await event.update({
          status: 'FAILED',
          retry_count: event.retry_count + 1
        });
      }
    } catch (err) {
      logger.error(`[Outbox] Failed to publish notification event ${event.id}: ${err.message}`);
      await event.update({
        status: 'FAILED',
        retry_count: event.retry_count + 1
      });
    }
  }

  return pendingEvents.length;
}
