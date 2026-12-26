import { randomUUID } from 'crypto';
import { createLogger, publishWithConfirm } from '@vyapaar/shared';
import { OutboxEvent } from '../models/index.js';
import { EXCHANGE_NAME, getChannel } from '../config/messaging.js';

const logger = createLogger('workflow-publisher');

export async function recordOutboxEvent({
  organizationId,
  aggregateType = 'workflow_instance',
  aggregateId,
  eventType,
  data,
  transaction
}) {
  const eventId = randomUUID();
  const envelope = {
    specversion: '1.0',
    id: eventId,
    source: '/services/workflow',
    type: eventType,
    datacontenttype: 'application/json',
    time: new Date().toISOString(),
    subject: `${organizationId}/${aggregateId}`,
    data: {
      organizationId,
      ...data
    }
  };

  const outbox = await OutboxEvent.create(
    {
      organizationId,
      aggregateType,
      aggregateId,
      eventType,
      routingKey: eventType,
      payload: envelope,
      status: 'pending'
    },
    { transaction }
  );

  return outbox;
}

export async function flushOutboxBatch() {
  const channel = getChannel();
  if (!channel) return 0;

  const pending = await OutboxEvent.findAll({
    where: { status: 'pending', aggregateType: ['workflow_instance', 'workflow', 'workflow_task'] },
    limit: 50,
    order: [['createdAt', 'ASC']]
  });

  let published = 0;
  for (const evt of pending) {
    try {
      await publishWithConfirm(channel, EXCHANGE_NAME, evt.routingKey, Buffer.from(JSON.stringify(evt.payload)), {
        persistent: true,
        contentType: 'application/json'
      });
      await evt.update({ status: 'published', publishedAt: new Date() });
      published += 1;
    } catch (err) {
      logger.warn({ err: err.message, outboxId: evt.id }, 'Failed to publish workflow outbox event');
      await evt.update({ attempts: evt.attempts + 1 });
    }
  }
  return published;
}
