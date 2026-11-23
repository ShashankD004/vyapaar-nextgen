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
    where: { status: 'pending' },
    limit: batchSize,
    order: [['created_at', 'ASC']]
  });

  if (pendingEvents.length === 0) return 0;

  for (const event of pendingEvents) {
    try {
      const published = channel.publish(
        config.rabbitmq.exchange,
        event.routing_key,
        Buffer.from(JSON.stringify(event.payload)),
        {
          persistent: true,
          contentType: 'application/json'
        }
      );

      if (published) {
        await event.update({ status: 'published' });
      } else {
        await event.update({
          status: 'failed',
          retry_count: event.retry_count + 1
        });
      }
    } catch (err) {
      logger.error(`[Outbox] Failed to publish event ${event.id}: ${err.message}`);
      await event.update({
        status: 'failed',
        retry_count: event.retry_count + 1
      });
    }
  }

  return pendingEvents.length;
}
