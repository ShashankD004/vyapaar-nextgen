import { createEventEnvelope, logger } from '@vyapaar/shared';
import { getRabbitMQChannel } from '../config/messaging.js';
import { OutboxEvent } from '../models/OutboxEvent.js';
import { CUSTOMER_ROUTING_KEYS } from './customer.events.js';

export class CustomerPublisher {
  /**
   * Records a CloudEvents v1.0 event in the transactional outbox table
   * and attempts immediate AMQP publication if a channel is connected.
   */
  async publish({
    type,
    aggregateType,
    aggregateId,
    data,
    correlationId,
    transaction = null
  }) {
    const envelope = createEventEnvelope({
      type,
      source: '/services/customers-service',
      datacontenttype: 'application/json',
      correlationId,
      metadata: {
        schemaVersion: '1.0.0',
        aggregateType,
        aggregateId
      },
      data
    });

    const outboxRecord = await OutboxEvent.create(
      {
        event_type: type,
        aggregate_type: aggregateType,
        aggregate_id: aggregateId,
        payload: envelope,
        status: 'pending'
      },
      { transaction }
    );

    // If active channel exists and not inside an open transaction, attempt immediate dispatch
    const channel = getRabbitMQChannel();
    if (channel && !transaction) {
      const routingKey = CUSTOMER_ROUTING_KEYS[type] || 'customer.event.v1';
      try {
        channel.publish(
          'vyapaar.events.topic',
          routingKey,
          Buffer.from(JSON.stringify(envelope)),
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
        logger.warn({ err: err.message, eventType: type }, 'Failed immediate outbox publish to RabbitMQ');
      }
    }

    return envelope;
  }
}

export const customerPublisher = new CustomerPublisher();
