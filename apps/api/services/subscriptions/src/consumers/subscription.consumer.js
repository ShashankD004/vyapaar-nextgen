import { ProcessedEvent } from '../models/index.js';
import { EXCHANGE_NAME, getChannel } from '../config/messaging.js';
import { handlePaymentConfirmed, handlePaymentFailed, recordUsageDelta } from '../services/subscription.service.js';

export async function handleInboundEvent(envelope) {
  const eventId = envelope?.id;
  const eventType = envelope?.type;
  const data = envelope?.data || {};
  const organizationId = data.organizationId;

  if (!eventId || !eventType || !organizationId) {
    return { processed: false };
  }

  if (eventType === 'subscription_payment.confirmed.v1') {
    return handlePaymentConfirmed({
      organizationId,
      subscriptionId: data.subscriptionId,
      billingRecordId: data.billingRecordId,
      paymentEventId: eventId,
      paymentReference: data.paymentReference
    });
  }

  if (eventType === 'subscription_payment.failed.v1') {
    const dup = await ProcessedEvent.findByPk(eventId);
    if (dup) return { duplicate: true };
    await handlePaymentFailed({
      organizationId,
      subscriptionId: data.subscriptionId,
      paymentEventId: eventId,
      reason: data.reason
    });
    await ProcessedEvent.create({ eventId, eventType });
    return { processed: true };
  }

  if (eventType === 'file.available.v1') {
    return recordUsageDelta({
      organizationId,
      featureCode: 'storage_bytes',
      delta: Number(data.fileSize || 0),
      eventId
    });
  }

  if (eventType === 'file.deleted.v1') {
    return recordUsageDelta({
      organizationId,
      featureCode: 'storage_bytes',
      delta: -Number(data.fileSize || 0),
      eventId
    });
  }

  return { processed: false };
}

export async function startSubscriptionConsumer() {
  const channel = getChannel();
  if (!channel) return;
  const queue = 'subscriptions.service.events';
  await channel.assertQueue(queue, { durable: true });
  await channel.bindQueue(queue, EXCHANGE_NAME, 'subscription_payment.#');
  await channel.bindQueue(queue, EXCHANGE_NAME, 'file.available.v1');
  await channel.bindQueue(queue, EXCHANGE_NAME, 'file.deleted.v1');

  channel.consume(queue, async (msg) => {
    if (!msg) return;
    try {
      const envelope = JSON.parse(msg.content.toString());
      await handleInboundEvent(envelope);
      channel.ack(msg);
    } catch {
      channel.nack(msg, false, false);
    }
  });
}
