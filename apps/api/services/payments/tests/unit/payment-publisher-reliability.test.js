import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import crypto from 'node:crypto';
import { sequelize } from '../../src/config/database.js';
import { OutboxEvent } from '../../src/models/OutboxEvent.js';
import { PaymentEventPublisher } from '../../src/events/payment.publisher.js';

describe('PaymentEventPublisher Reliability & Recovery', () => {
  const publisher = new PaymentEventPublisher();

  beforeAll(async () => {
    await sequelize.sync();
  });

  beforeEach(async () => {
    await OutboxEvent.destroy({ where: {} });
  });

  afterAll(async () => {
    await OutboxEvent.destroy({ where: {} });
  });

  it('keeps outbox events pending when RabbitMQ channel is unavailable (never false-published)', async () => {
    const eventId = crypto.randomUUID();
    await publisher.recordOutboxEvent({
      organizationId: crypto.randomUUID(),
      eventId,
      eventType: 'payment.allocated.v1',
      aggregateId: crypto.randomUUID(),
      aggregateType: 'payment',
      payload: { id: eventId, type: 'payment.allocated.v1', data: { amount: '1000.00' } }
    });

    const dispatched = await publisher.dispatchPendingOutboxEvents({ getChannel: () => null });
    expect(dispatched).toBe(0);

    const record = await OutboxEvent.findOne({ where: { event_id: eventId } });
    expect(record.status).toBe('pending');
    expect(record.published_at).toBeNull();
    expect(record.retry_count).toBe(0);
  });

  it('tracks retry_count and last_error on broker failure, then recovers when RabbitMQ becomes available', async () => {
    const eventId = crypto.randomUUID();
    await publisher.recordOutboxEvent({
      organizationId: crypto.randomUUID(),
      eventId,
      eventType: 'payment.allocated.v1',
      aggregateId: crypto.randomUUID(),
      aggregateType: 'payment',
      payload: { id: eventId, type: 'payment.allocated.v1', data: { amount: '1000.00' } }
    });

    // 1. Simulate broker publish failure (channel buffer full / error)
    const failingChannel = {
      publish: () => false
    };
    const firstTry = await publisher.dispatchPendingOutboxEvents({
      maxRetries: 3,
      getChannel: () => failingChannel
    });
    expect(firstTry).toBe(0);

    let record = await OutboxEvent.findOne({ where: { event_id: eventId } });
    expect(record.status).toBe('pending');
    expect(record.retry_count).toBe(1);
    expect(record.last_error).toContain('write buffer is full');

    // 2. Simulate RabbitMQ recovery
    const publishedMessages = [];
    const healthyChannel = {
      publish: (exchange, routingKey, content, options) => {
        publishedMessages.push({ exchange, routingKey, content: JSON.parse(content.toString()), options });
        return true;
      }
    };
    const recovered = await publisher.dispatchPendingOutboxEvents({
      maxRetries: 3,
      getChannel: () => healthyChannel
    });
    expect(recovered).toBe(1);
    expect(publishedMessages).toHaveLength(1);
    expect(publishedMessages[0].routingKey).toBe('payment.allocated.v1');
    expect(publishedMessages[0].options.messageId).toBe(eventId);

    record = await OutboxEvent.findOne({ where: { event_id: eventId } });
    expect(record.status).toBe('published');
    expect(record.published_at).not.toBeNull();
    expect(record.last_error).toBeNull();
  });

  it('transitions to failed once maxRetries is exhausted', async () => {
    const eventId = crypto.randomUUID();
    await publisher.recordOutboxEvent({
      organizationId: crypto.randomUUID(),
      eventId,
      eventType: 'payment.allocated.v1',
      aggregateId: crypto.randomUUID(),
      aggregateType: 'payment',
      payload: { id: eventId, type: 'payment.allocated.v1', data: {} }
    });

    const throwingChannel = {
      publish: () => {
        throw new Error('Channel closed');
      }
    };

    await publisher.dispatchPendingOutboxEvents({ maxRetries: 2, getChannel: () => throwingChannel });
    let record = await OutboxEvent.findOne({ where: { event_id: eventId } });
    expect(record.status).toBe('pending');
    expect(record.retry_count).toBe(1);

    await publisher.dispatchPendingOutboxEvents({ maxRetries: 2, getChannel: () => throwingChannel });
    record = await OutboxEvent.findOne({ where: { event_id: eventId } });
    expect(record.status).toBe('failed');
    expect(record.retry_count).toBe(2);
    expect(record.last_error).toBe('Channel closed');
  });

  it('waits for ConfirmChannel broker ack before marking published, keeps pending on broker nack, and ignores unrelated aggregate_types', async () => {
    const paymentEventId = crypto.randomUUID();
    const invoiceEventId = crypto.randomUUID();

    await publisher.recordOutboxEvent({
      organizationId: crypto.randomUUID(),
      eventId: paymentEventId,
      eventType: 'payment.allocated.v1',
      aggregateId: crypto.randomUUID(),
      aggregateType: 'payment',
      payload: { id: paymentEventId, type: 'payment.allocated.v1', data: { amount: '1000.00' } }
    });

    // Unrelated invoice event in shared outbox_events
    await publisher.recordOutboxEvent({
      organizationId: crypto.randomUUID(),
      eventId: invoiceEventId,
      eventType: 'vyapaar.invoice.created',
      aggregateId: crypto.randomUUID(),
      aggregateType: 'invoice',
      payload: { id: invoiceEventId, type: 'vyapaar.invoice.created', data: {} }
    });

    // 1. ConfirmChannel nack -> stays pending
    const nackingConfirmChannel = {
      waitForConfirms: async () => {},
      publish: (_ex, _rk, _buf, _opts, cb) => {
        setTimeout(() => cb(new Error('Broker basic.nack')), 5);
        return true;
      }
    };
    const nackCount = await publisher.dispatchPendingOutboxEvents({
      maxRetries: 3,
      getChannel: () => nackingConfirmChannel
    });
    expect(nackCount).toBe(0);

    let payRec = await OutboxEvent.findOne({ where: { event_id: paymentEventId } });
    expect(payRec.status).toBe('pending');
    expect(payRec.retry_count).toBe(1);
    expect(payRec.last_error).toBe('Broker basic.nack');

    // 2. ConfirmChannel ack -> becomes published, invoice event untouched
    const ackingConfirmChannel = {
      waitForConfirms: async () => {},
      publish: (_ex, _rk, _buf, _opts, cb) => {
        setTimeout(() => cb(null), 5);
        return true;
      }
    };
    const ackCount = await publisher.dispatchPendingOutboxEvents({
      maxRetries: 3,
      getChannel: () => ackingConfirmChannel
    });
    expect(ackCount).toBe(1);

    payRec = await OutboxEvent.findOne({ where: { event_id: paymentEventId } });
    expect(payRec.status).toBe('published');
    expect(payRec.published_at).not.toBeNull();
    expect(payRec.last_error).toBeNull();

    const invRec = await OutboxEvent.findOne({ where: { event_id: invoiceEventId } });
    expect(invRec.status).toBe('pending');
    expect(invRec.retry_count).toBe(0);
  });
});
