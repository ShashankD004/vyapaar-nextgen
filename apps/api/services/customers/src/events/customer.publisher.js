import { createEventEnvelope, logger, publishWithConfirm } from '@vyapaar/shared';
import { getRabbitMQChannel } from '../config/messaging.js';
import { OutboxEvent } from '../models/OutboxEvent.js';
import { CUSTOMER_ROUTING_KEYS } from './customer.events.js';

export class CustomerPublisher {
  /**
   * Records a CloudEvents v1.0 event in the transactional outbox table
   * and schedules/executes AMQP publication after DB transaction commitment.
   */
  async publish({
    type,
    aggregateType,
    aggregateId,
    organizationId = null,
    actorId = null,
    data,
    correlationId,
    transaction = null
  }) {
    const resolvedOrgId = organizationId || data?.organization_id || data?.organizationId || null;
    const resolvedActorId = actorId || data?.actor_id || data?.created_by || data?.updated_by || null;

    const envelope = createEventEnvelope({
      type,
      source: '/services/customers-service',
      datacontenttype: 'application/json',
      correlationId,
      metadata: {
        schemaVersion: '1.0.0',
        eventVersion: '1.0',
        aggregateType,
        aggregateId,
        organizationId: resolvedOrgId,
        actorId: resolvedActorId
      },
      data: {
        ...data,
        ...(resolvedOrgId ? { organizationId: resolvedOrgId } : {})
      }
    });

    // Attach structured domain fields explicitly for downstream consumer compatibility
    const eventPayload = {
      ...envelope,
      eventId: envelope.id,
      eventType: CUSTOMER_ROUTING_KEYS[type] || type,
      eventVersion: '1.0',
      occurredAt: envelope.time,
      organizationId: resolvedOrgId,
      aggregateId,
      actorId: resolvedActorId,
      payload: envelope.data
    };

    const outboxRecord = await OutboxEvent.create(
      {
        event_type: type,
        aggregate_type: aggregateType,
        aggregate_id: aggregateId,
        payload: eventPayload,
        status: 'pending'
      },
      { transaction }
    );

    const dispatchNow = async () => {
      const channel = getRabbitMQChannel();
      if (!channel) return;
      const routingKey = CUSTOMER_ROUTING_KEYS[type] || 'customer.event.v1';
      try {
        channel.publish(
          'vyapaar.events.topic',
          routingKey,
          Buffer.from(JSON.stringify(eventPayload)),
          {
            persistent: true,
            contentType: 'application/json',
            correlationId,
            messageId: envelope.id,
            timestamp: Date.now()
          }
        );

        await outboxRecord.update({
          status: 'published',
          published_at: new Date()
        });
      } catch (err) {
        await outboxRecord.update({
          retry_count: (outboxRecord.retry_count || 0) + 1,
          error: err.message
        });
        logger.warn({ err: err.message, eventType: type }, 'Failed outbox publish to RabbitMQ; queued for retry');
      }
    };

    if (transaction && typeof transaction.afterCommit === 'function') {
      transaction.afterCommit(() => {
        dispatchNow().catch(() => {});
      });
    } else if (!transaction) {
      await dispatchNow();
    }

    return eventPayload;
  }

  /**
   * Retries pending outbox events with exponential guard up to maxRetries.
   */
  async flushPendingOutbox({ maxRetries = 5, limit = 50 } = {}) {
    const channel = getRabbitMQChannel();
    if (!channel) return { published: 0, failed: 0 };

    const pending = await OutboxEvent.findAll({
      where: { status: 'pending', aggregate_type: ['customer'] },
      order: [['created_at', 'ASC']],
      limit
    });

    let published = 0;
    let failed = 0;

    for (const record of pending) {
      const routingKey = CUSTOMER_ROUTING_KEYS[record.event_type] || 'customer.event.v1';
      try {
        await publishWithConfirm(
          channel,
          'vyapaar.events.topic',
          routingKey,
          Buffer.from(JSON.stringify(record.payload)),
          {
            persistent: true,
            contentType: 'application/json',
            messageId: record.payload?.eventId || record.id
          }
        );
        await record.update({ status: 'published', published_at: new Date(), error: null });
        published += 1;
      } catch (err) {
        const nextRetry = (record.retry_count || 0) + 1;
        await record.update({
          retry_count: nextRetry,
          status: nextRetry >= maxRetries ? 'failed' : 'pending',
          error: err.message
        });
        failed += 1;
      }
    }

    return { published, failed };
  }
}

export const customerPublisher = new CustomerPublisher();
