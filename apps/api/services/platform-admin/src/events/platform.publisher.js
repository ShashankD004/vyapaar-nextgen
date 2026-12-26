import { randomUUID } from 'crypto';
import { publishWithConfirm } from '@vyapaar/shared';
import { OutboxEvent } from '../models/index.js';
import { EXCHANGE_NAME, getChannel } from '../config/messaging.js';

export async function recordOutboxEvent({
  aggregateType = 'platform_admin',
  aggregateId,
  eventType,
  data,
  transaction
}) {
  const envelope = {
    specversion: '1.0',
    id: randomUUID(),
    source: '/services/platform-admin',
    type: eventType,
    datacontenttype: 'application/json',
    time: new Date().toISOString(),
    subject: String(aggregateId),
    data
  };

  return OutboxEvent.create(
    {
      aggregateType,
      aggregateId,
      eventType,
      routingKey: eventType,
      payload: envelope,
      status: 'pending'
    },
    { transaction }
  );
}

export async function flushOutboxBatch() {
  const channel = getChannel();
  if (!channel) return 0;

  const pending = await OutboxEvent.findAll({
    where: { status: 'pending', aggregateType: ['platform_admin', 'tenant', 'platform'] },
    limit: 50,
    order: [['createdAt', 'ASC']]
  });

  let count = 0;
  for (const evt of pending) {
    try {
      await publishWithConfirm(channel, EXCHANGE_NAME, evt.routingKey, Buffer.from(JSON.stringify(evt.payload)), {
        persistent: true,
        contentType: 'application/json'
      });
      await evt.update({ status: 'published', publishedAt: new Date() });
      count += 1;
    } catch {
      await evt.update({ attempts: evt.attempts + 1 });
    }
  }
  return count;
}
