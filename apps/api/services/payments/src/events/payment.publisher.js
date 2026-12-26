import { OutboxEvent } from '../models/OutboxEvent.js';
import { getRabbitMQChannel, EXCHANGE_NAME } from '../config/messaging.js';
import { logger } from '@vyapaar/shared';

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

export class PaymentEventPublisher {
  /**
   * Persists an event to the Transactional Outbox inside an existing DB transaction.
   */
  async recordOutboxEvent({
    organizationId,
    eventId,
    eventType,
    aggregateId,
    aggregateType = 'payment',
    payload
  }, transaction) {
    return OutboxEvent.create(
      {
        organization_id: organizationId,
        event_id: eventId,
        event_type: eventType,
        aggregate_type: aggregateType,
        aggregate_id: aggregateId,
        payload,
        status: 'pending'
      },
      { transaction }
    );
  }

  /**
   * Publishes all pending outbox records to RabbitMQ topic exchange.
   * Never marks an event as published unless broker publication succeeds.
   */
  async dispatchPendingOutboxEvents({ maxRetries = 5, limit = 50, getChannel = getRabbitMQChannel } = {}) {
    const channel = getChannel();
    if (!channel) {
      return 0;
    }

    const pendingEvents = await OutboxEvent.findAll({
      where: {
        status: 'pending',
        aggregate_type: ['payment', 'payment_allocation']
      },
      limit,
      order: [['created_at', 'ASC']]
    });

    if (pendingEvents.length === 0) return 0;

    let dispatchedCount = 0;
    for (const record of pendingEvents) {
      try {
        const routingKey = record.event_type.startsWith('vyapaar.')
          ? record.event_type.slice('vyapaar.'.length)
          : record.event_type;
        const content = Buffer.from(JSON.stringify(record.payload));
        await publishWithConfirm(channel, EXCHANGE_NAME, routingKey, content, {
          persistent: true,
          contentType: 'application/json',
          messageId: record.event_id,
          timestamp: Date.now()
        });

        await record.update({
          status: 'published',
          published_at: new Date(),
          last_error: null
        });
        dispatchedCount++;
      } catch (err) {
        const nextRetryCount = (record.retry_count || 0) + 1;
        logger.warn(`Failed to dispatch outbox event ${record.event_id}: ${err.message}`);
        await record.update({
          retry_count: nextRetryCount,
          status: nextRetryCount >= maxRetries ? 'failed' : 'pending',
          last_error: err.message
        });
      }
    }

    return dispatchedCount;
  }
}

export const paymentEventPublisher = new PaymentEventPublisher();
