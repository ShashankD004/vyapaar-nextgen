import { logger } from '@vyapaar/shared';
import { getRabbitMQChannel } from '../config/messaging.js';
import { tenantStatusService } from '../services/tenant-status.service.js';

/**
 * Processes an organization/membership domain event to keep tenant isolation guards synchronized.
 */
export async function handleOrganizationEvent(eventPayload) {
  if (!eventPayload || !eventPayload.type) return;
  const { type, data } = eventPayload;

  switch (type) {
    case 'vyapaar.organization.suspended':
    case 'organization.suspended.v1': {
      const orgId = data?.id || data?.organization_id || data?.organizationId;
      await tenantStatusService.suspendOrganization(orgId);
      break;
    }
    case 'vyapaar.organization.reactivated':
    case 'organization.reactivated.v1': {
      const orgId = data?.id || data?.organization_id || data?.organizationId;
      await tenantStatusService.reactivateOrganization(orgId);
      break;
    }
    case 'vyapaar.membership.removed':
    case 'membership.removed.v1': {
      const orgId = data?.organization_id || data?.organizationId;
      const userId = data?.user_id || data?.userId;
      await tenantStatusService.setMemberStatus(orgId, userId, 'removed');
      break;
    }
    case 'vyapaar.membership.updated':
    case 'vyapaar.membership.suspended':
    case 'membership.updated.v1': {
      const orgId = data?.organization_id || data?.organizationId;
      const userId = data?.user_id || data?.userId;
      const status = data?.membership_status || data?.status;
      if (status) {
        await tenantStatusService.setMemberStatus(orgId, userId, status);
      }
      break;
    }
    default:
      break;
  }
}

/**
 * Subscribes Customers Service to Organization lifecycle and membership events via RabbitMQ.
 */
export async function setupOrganizationEventConsumer() {
  const channel = getRabbitMQChannel();
  if (!channel) {
    logger.warn('RabbitMQ channel unavailable; skipping Customers organization event consumer setup');
    return;
  }

  const exchangeName = 'vyapaar.events.topic';
  const dlxName = 'vyapaar.events.dlx';
  const queueName = 'customers.organization-events';
  const dlqName = 'customers.organization-events.dlq';

  try {
    await channel.assertQueue(dlqName, { durable: true });
    await channel.bindQueue(dlqName, dlxName, '#');

    await channel.assertQueue(queueName, {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': dlxName,
        'x-dead-letter-routing-key': 'customers.dlq'
      }
    });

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
        await handleOrganizationEvent(payload);
        channel.ack(msg);
      } catch (err) {
        logger.error({ err: err.message }, 'Failed processing organization event in Customers Service');
        channel.nack(msg, false, false);
      }
    });

    logger.info('Customers Service organization event consumer registered successfully');
  } catch (err) {
    logger.warn({ err: err.message }, 'Failed to register Customers Service RabbitMQ consumer');
  }
}
