import { createEventEnvelope, logger } from '@vyapaar/shared';
import { getRabbitMQChannel } from '../config/messaging.js';
import { OutboxEvent } from '../models/OutboxEvent.js';
import { PRODUCT_ROUTING_KEYS } from './product.events.js';

async function publishWithConfirm(channel, exchange, routingKey, content, options) {
  if (typeof channel.waitForConfirms === 'function' || channel.publish.length >= 5) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error('RabbitMQ publisher confirmation timeout'));
        }
      }, 5000);
      const ok = channel.publish(exchange, routingKey, content, options, (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (err) return reject(err);
        resolve(true);
      });
      if (ok === false && !settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error('RabbitMQ channel write buffer is full'));
      }
    });
  }
  const ok = channel.publish(exchange, routingKey, content, options);
  if (ok === false) {
    throw new Error('RabbitMQ channel write buffer is full');
  }
  return true;
}

export class ProductPublisher {
  /**
   * Records a CloudEvents v1.0 event in the transactional outbox table
   * and executes AMQP publication after DB transaction commit.
   */
  async publish({
    type,
    aggregateType = 'product',
    aggregateId,
    organizationId,
    actorId = null,
    data,
    correlationId,
    transaction = null
  }) {
    const resolvedOrgId = organizationId || data?.organization_id || data?.organizationId;
    const resolvedActorId = actorId || data?.actor_id || data?.created_by || data?.updated_by || null;

    const envelope = createEventEnvelope({
      type,
      source: '/services/products-service',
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

    const eventPayload = {
      ...envelope,
      eventId: envelope.id,
      eventType: PRODUCT_ROUTING_KEYS[type] || type,
      eventVersion: '1.0',
      occurredAt: envelope.time,
      organizationId: resolvedOrgId,
      aggregateId,
      actorId: resolvedActorId,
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
      const channel = getRabbitMQChannel();
      if (!channel) return;
      const routingKey = PRODUCT_ROUTING_KEYS[type] || 'product.event.v1';
      try {
        await publishWithConfirm(
          channel,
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
          published_at: new Date(),
          last_error: null
        });
      } catch (err) {
        await outboxRecord.update({
          attempts: (outboxRecord.attempts || 0) + 1,
          last_error: err.message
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
   * Retries pending outbox events with bounded retry tracking.
   */
  async flushPendingOutbox({ maxRetries = 5, limit = 50 } = {}) {
    const channel = getRabbitMQChannel();
    if (!channel) return { published: 0, failed: 0 };

    const pending = await OutboxEvent.findAll({
      where: { status: 'pending', aggregate_type: ['product'] },
      order: [['created_at', 'ASC']],
      limit
    });

    let published = 0;
    let failed = 0;

    for (const record of pending) {
      const routingKey = PRODUCT_ROUTING_KEYS[record.event_type] || 'product.event.v1';
      try {
        await publishWithConfirm(
          channel,
          'vyapaar.events.topic',
          routingKey,
          Buffer.from(JSON.stringify(record.payload)),
          {
            persistent: true,
            contentType: 'application/json',
            messageId: record.event_id || record.id
          }
        );
        await record.update({ status: 'published', published_at: new Date(), last_error: null });
        published += 1;
      } catch (err) {
        const nextAttempts = (record.attempts || 0) + 1;
        await record.update({
          attempts: nextAttempts,
          status: nextAttempts >= maxRetries ? 'failed' : 'pending',
          last_error: err.message
        });
        failed += 1;
      }
    }

    return { published, failed };
  }
}

export const productPublisher = new ProductPublisher();
