import { logger } from '@vyapaar/shared';
import { getRabbitMQChannel } from '../config/messaging.js';
import { ProcessedEvent } from '../models/index.js';
import { tenantStatusService } from '../services/tenant-status.service.js';

export async function handleInboundEvent(eventPayload) {
  if (!eventPayload || !eventPayload.type) return;
  const { type, data, id: rawEventId, eventId } = eventPayload;
  const dedupeId = eventId || rawEventId;

  if (dedupeId) {
    const existing = await ProcessedEvent.findByPk(dedupeId);
    if (existing) return;
  }

  switch (type) {
    case 'vyapaar.organization.suspended':
    case 'organization.suspended.v1': {
      await tenantStatusService.suspendOrganization(data?.id || data?.organization_id || data?.organizationId);
      break;
    }
    case 'vyapaar.organization.reactivated':
    case 'organization.reactivated.v1': {
      await tenantStatusService.reactivateOrganization(data?.id || data?.organization_id || data?.organizationId);
      break;
    }
    case 'vyapaar.membership.removed':
    case 'membership.removed.v1': {
      await tenantStatusService.setMemberStatus(
        data?.organization_id || data?.organizationId,
        data?.user_id || data?.userId,
        'removed'
      );
      break;
    }
    case 'vyapaar.membership.updated':
    case 'vyapaar.membership.suspended':
    case 'membership.updated.v1': {
      const status = data?.membership_status || data?.status;
      if (status) {
        await tenantStatusService.setMemberStatus(
          data?.organization_id || data?.organizationId,
          data?.user_id || data?.userId,
          status
        );
      }
      break;
    }
    default:
      return;
  }

  if (dedupeId) {
    await ProcessedEvent.create({
      event_id: dedupeId,
      event_type: type,
      processed_at: new Date()
    }).catch(() => {});
  }
}

export async function setupCreditNoteEventConsumer() {
  const channel = await getRabbitMQChannel();
  if (!channel) {
    logger.warn('RabbitMQ channel unavailable; skipping Credit Notes event consumer setup');
    return;
  }

  const exchangeName = 'vyapaar.events.topic';
  const queueName = 'credit-notes.domain-events';

  try {
    await channel.assertQueue(queueName, { durable: true });
    await channel.bindQueue(queueName, exchangeName, 'organization.*');
    await channel.bindQueue(queueName, exchangeName, 'membership.*');

    await channel.consume(queueName, async (msg) => {
      if (!msg) return;
      try {
        const parsed = JSON.parse(msg.content.toString());
        await handleInboundEvent(parsed);
        channel.ack(msg);
      } catch (err) {
        logger.error({ err: err.message }, 'Error processing Credit Notes inbound event');
        channel.nack(msg, false, false);
      }
    });
  } catch (err) {
    logger.warn({ err: err.message }, 'Failed setting up Credit Notes event consumer');
  }
}
