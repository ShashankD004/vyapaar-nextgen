import { createEventEnvelope, logger, publishWithConfirm } from '@vyapaar/shared';
import { getRabbitMQChannel } from '../config/messaging.js';
import { OutboxEvent } from '../models/OutboxEvent.js';
import { CREDIT_NOTE_ROUTING_KEYS } from './credit-note.events.js';

export class CreditNotePublisher {
  async publish({
    type,
    aggregateType = 'credit_note',
    aggregateId,
    organizationId,
    actorId = null,
    data,
    correlationId,
    transaction = null
  }) {
    const resolvedOrgId = organizationId || data?.organization_id || data?.organizationId;
    const resolvedActorId = actorId || data?.actor_id || data?.created_by || null;

    const envelope = createEventEnvelope({
      type,
      source: '/services/credit-note-service',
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
      eventType: CREDIT_NOTE_ROUTING_KEYS[type] || type,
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
      const channel = await getRabbitMQChannel();
      if (!channel) return;
      const routingKey = CREDIT_NOTE_ROUTING_KEYS[type] || 'credit_note.event.v1';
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
          published_at: new Date(),
          last_error: null
        });
      } catch (err) {
        await outboxRecord.update({
          attempts: (outboxRecord.attempts || 0) + 1,
          last_error: err.message
        });
        logger.warn({ err: err.message, eventType: type }, 'Failed credit-note outbox publish; queued for retry');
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

  async flushPendingOutbox({ maxRetries = 5, limit = 50 } = {}) {
    const channel = await getRabbitMQChannel();
    if (!channel) return { published: 0, failed: 0 };

    const pending = await OutboxEvent.findAll({
      where: { status: 'pending', aggregate_type: ['credit_note', 'credit_note_application'] },
      order: [['created_at', 'ASC']],
      limit
    });

    let published = 0;
    let failed = 0;

    for (const record of pending) {
      const routingKey = CREDIT_NOTE_ROUTING_KEYS[record.event_type] || 'credit_note.event.v1';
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

export const creditNotePublisher = new CreditNotePublisher();
