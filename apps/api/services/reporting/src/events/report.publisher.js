import { createEventEnvelope, logger } from '@vyapaar/shared';
import { getRabbitMQChannel } from '../config/messaging.js';
import { OutboxEvent } from '../models/OutboxEvent.js';
import { REPORT_ROUTING_KEYS } from './report.events.js';

export class ReportPublisher {
  async publish({
    type,
    aggregateType = 'report_execution',
    aggregateId,
    organizationId,
    actorId = null,
    data,
    correlationId,
    transaction = null
  }) {
    const resolvedOrgId = organizationId || data?.organization_id || data?.organizationId;
    const envelope = createEventEnvelope({
      type,
      source: '/services/reporting-service',
      datacontenttype: 'application/json',
      correlationId,
      metadata: {
        schemaVersion: '1.0.0',
        eventVersion: '1.0',
        aggregateType,
        aggregateId,
        organizationId: resolvedOrgId,
        actorId
      },
      data: { ...data, ...(resolvedOrgId ? { organizationId: resolvedOrgId } : {}) }
    });

    const eventPayload = {
      ...envelope,
      eventId: envelope.id,
      eventType: REPORT_ROUTING_KEYS[type] || type,
      eventVersion: '1.0',
      occurredAt: envelope.time,
      organizationId: resolvedOrgId,
      aggregateId,
      actorId,
      payload: envelope.data
    };

    const outboxRecord = await OutboxEvent.create(
      {
        event_id: envelope.id,
        event_type: type,
        aggregate_type: aggregateType,
        aggregate_id: aggregateId,
        organization_id: resolvedOrgId,
        payload: eventPayload,
        status: 'pending'
      },
      { transaction }
    );

    const dispatchNow = async () => {
      const channel = await getRabbitMQChannel();
      if (!channel) return;
      const routingKey = REPORT_ROUTING_KEYS[type] || 'report.event.v1';
      try {
        channel.publish(
          'vyapaar.events.topic',
          routingKey,
          Buffer.from(JSON.stringify(eventPayload)),
          { persistent: true, contentType: 'application/json', correlationId, messageId: envelope.id }
        );
        await outboxRecord.update({ status: 'published', published_at: new Date(), last_error: null });
      } catch (err) {
        await outboxRecord.update({ attempts: (outboxRecord.attempts || 0) + 1, last_error: err.message });
        logger.warn({ err: err.message, eventType: type }, 'Failed reporting outbox publish');
      }
    };

    if (transaction && typeof transaction.afterCommit === 'function') {
      transaction.afterCommit(() => { dispatchNow().catch(() => {}); });
    } else if (!transaction) {
      await dispatchNow();
    }
    return eventPayload;
  }
}

export const reportPublisher = new ReportPublisher();
