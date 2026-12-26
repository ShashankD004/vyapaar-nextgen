import { logger } from '@vyapaar/shared';
import { getRabbitMQChannel } from '../config/messaging.js';
import { ProcessedEvent } from '../models/ProcessedEvent.js';
import { redisClient } from '../config/redis.js';

export async function handleInboundPaymentEvent(eventPayload) {
  if (!eventPayload || !eventPayload.type) return;
  const { type, data, id: rawEventId, eventId } = eventPayload;
  const dedupeId = eventId || rawEventId;

  if (dedupeId) {
    const existing = await ProcessedEvent.findByPk(dedupeId).catch(() => null);
    if (existing) return;
  }

  // Handle organization suspension or membership deactivation
  if (type.includes('organization.suspended')) {
    const orgId = data?.id || data?.organization_id;
    if (orgId && redisClient) {
      await redisClient.set(`tenant:status:${orgId}`, 'suspended', 'EX', 86400);
    }
  } else if (type.includes('organization.reactivated')) {
    const orgId = data?.id || data?.organization_id;
    if (orgId && redisClient) {
      await redisClient.del(`tenant:status:${orgId}`);
    }
  }

  if (dedupeId) {
    await ProcessedEvent.create({
      event_id: dedupeId,
      event_type: type,
      processed_at: new Date()
    }).catch(() => {});
  }
}

let activeConsumerChannel = null;

export async function startPaymentConsumer() {
  const channel = getRabbitMQChannel();
  if (!channel || activeConsumerChannel === channel) return;
  activeConsumerChannel = channel;

  try {
    const queue = 'payments.events.queue';
    await channel.consume(queue, async (msg) => {
      if (!msg) return;
      try {
        const payload = JSON.parse(msg.content.toString());
        await handleInboundPaymentEvent(payload);
        channel.ack(msg);
      } catch (err) {
        logger.error('Error processing message in payments queue:', err);
        channel.nack(msg, false, false);
      }
    });
    logger.info('Payments event consumer started successfully.');
  } catch (err) {
    logger.warn(`Could not start payments consumer: ${err.message}`);
  }
}
