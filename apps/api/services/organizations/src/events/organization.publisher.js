import { getRabbitChannel } from '../config/messaging.js';
import { config } from '../config/env.js';
import { outboxRepository } from '../repositories/outbox.repository.js';
import { ORG_EVENT_TYPES, ROUTING_KEYS, buildEventEnvelope } from './organization.events.js';

export class OrganizationPublisher {
  async publish({ type, aggregateType, aggregateId, data, correlationId, transaction }) {
    const envelope = buildEventEnvelope(type, aggregateType, aggregateId, data, correlationId);

    // 1. Transactional outbox pattern: persist to outbox_events table
    let outboxRecord = null;
    try {
      outboxRecord = await outboxRepository.create(
        {
          event_type: type,
          aggregate_type: aggregateType,
          aggregate_id: aggregateId,
          payload: envelope,
          status: 'pending'
        },
        { transaction }
      );
    } catch (err) {
      console.error('[EventPublisher] Failed to write outbox event:', err.message);
    }

    // 2. Direct dispatch to RabbitMQ if channel available (outside transaction)
    const channel = await getRabbitChannel();
    if (channel) {
      const routingKey = ROUTING_KEYS[type] || `organization.${type.split('.').pop()}.v1`;
      try {
        const messageBuffer = Buffer.from(JSON.stringify(envelope));
        channel.publish(config.rabbitmq.exchange, routingKey, messageBuffer, {
          persistent: true,
          contentType: 'application/json',
          messageId: envelope.id,
          timestamp: Date.now()
        });

        if (outboxRecord) {
          await outboxRepository.markPublished(outboxRecord.id, { transaction });
        }
      } catch (pubErr) {
        console.warn(`[EventPublisher] RabbitMQ publish failed for ${type}: ${pubErr.message}`);
        if (outboxRecord) {
          await outboxRepository.markFailed(outboxRecord.id, pubErr.message, { transaction });
        }
      }
    }

    return envelope;
  }
}

export const organizationPublisher = new OrganizationPublisher();
export { ORG_EVENT_TYPES };

