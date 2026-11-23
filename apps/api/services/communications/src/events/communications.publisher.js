import { OutboxEvent } from '../models/OutboxEvent.js';
import { getChannel, TOPIC_EXCHANGE } from '../config/messaging.js';
import { logger } from '@vyapaar/shared';

export class CommunicationsPublisher {
  static async publishPendingOutbox(limit = 20) {
    const channel = getChannel();
    if (!channel) return 0;

    const pending = await OutboxEvent.findAll({
      where: { published: false },
      limit,
      order: [['created_at', 'ASC']]
    });

    let publishedCount = 0;

    for (const record of pending) {
      try {
        const payload = record.payload;
        const routingKey = record.event_type.replace('vyapaar.', '') + '.v1';

        const ok = channel.publish(
          TOPIC_EXCHANGE,
          routingKey,
          Buffer.from(JSON.stringify(payload)),
          {
            persistent: true,
            contentType: 'application/json',
            messageId: record.id
          }
        );

        if (ok) {
          record.published = true;
          record.published_at = new Date();
          await record.save();
          publishedCount++;
        }
      } catch (err) {
        logger.error(`[CommunicationsPublisher] Failed publishing event ${record.id}:`, err);
      }
    }

    return publishedCount;
  }
}
