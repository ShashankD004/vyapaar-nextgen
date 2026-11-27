import { getRabbitChannel as getRabbitMQChannel } from '../config/messaging.js';
import { cacheService } from '../services/cache.service.js';
import { logger } from '@vyapaar/shared';

/**
 * Handles incoming organization events to maintain cache coherence.
 */
export async function setupOrganizationEventConsumer() {
  const channel = getRabbitMQChannel();
  if (!channel) {
    logger.warn('RabbitMQ channel unavailable; skipping organization event consumer setup');
    return;
  }

  const exchangeName = 'vyapaar.events.topic';
  const queueName = 'access-control.organization-events';

  try {
    await channel.assertQueue(queueName, { durable: true });
    
    // Bind to organization and membership lifecycle events
    const routingKeys = [
      'organization.suspended.v1',
      'organization.reactivated.v1',
      'membership.removed.v1',
      'membership.updated.v1'
    ];

    for (const key of routingKeys) {
      await channel.bindQueue(queueName, exchangeName, key);
    }

    await channel.consume(queueName, async (msg) => {
      if (!msg) return;

      try {
        const payload = JSON.parse(msg.content.toString());
        const { type, data } = payload;

        logger.info({ type, data }, 'Access control consumer received event');

        if (type === 'organization.suspended.v1' && data?.organizationId) {
          await cacheService.invalidateOrganization(data.organizationId);
        } else if (
          (type === 'membership.removed.v1' || type === 'membership.updated.v1') &&
          data?.organizationId &&
          data?.userId
        ) {
          await cacheService.invalidate(data.organizationId, data.userId);
        }

        channel.ack(msg);
      } catch (err) {
        logger.error({ err }, 'Error processing message in access control consumer');
        channel.nack(msg, false, false); // Do not requeue poisoned message
      }
    });

    logger.info('Access control event consumer registered successfully');
  } catch (err) {
    logger.warn({ err: err.message }, 'Failed to set up access control RabbitMQ consumer');
  }
}
