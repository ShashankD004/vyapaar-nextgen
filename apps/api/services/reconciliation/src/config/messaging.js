import amqplib from 'amqplib';
import { config } from './env.js';
import { logger } from '@vyapaar/shared';

let connection = null;
let channel = null;

export const TOPIC_EXCHANGE = 'vyapaar.events.topic';
export const DLX_EXCHANGE = 'vyapaar.events.dlx';
export const RECONCILIATION_QUEUE = 'reconciliation.inbound.queue';
export const RECONCILIATION_DLQ = 'reconciliation.inbound.dlq';

export async function connectMessaging() {
  if (config.isTest) {
    logger.info('[Messaging] Test environment active, mocking AMQP broker');
    return { connection: null, channel: null };
  }

  try {
    connection = await amqplib.connect(config.rabbitmq.url);
    channel = await connection.createConfirmChannel();

    await channel.assertExchange(TOPIC_EXCHANGE, 'topic', { durable: true });
    await channel.assertExchange(DLX_EXCHANGE, 'topic', { durable: true });

    await channel.assertQueue(RECONCILIATION_DLQ, { durable: true });
    await channel.bindQueue(RECONCILIATION_DLQ, DLX_EXCHANGE, '#');

    await channel.assertQueue(RECONCILIATION_QUEUE, {
      durable: true,
      deadLetterExchange: DLX_EXCHANGE,
      deadLetterRoutingKey: 'reconciliation.failed'
    });

    await channel.bindQueue(RECONCILIATION_QUEUE, TOPIC_EXCHANGE, 'organization.*');
    await channel.bindQueue(RECONCILIATION_QUEUE, TOPIC_EXCHANGE, 'membership.*');
    await channel.bindQueue(RECONCILIATION_QUEUE, TOPIC_EXCHANGE, 'payment.reversed.v1');
    await channel.bindQueue(RECONCILIATION_QUEUE, TOPIC_EXCHANGE, 'payment.allocation_reversed.v1');

    logger.info('[Messaging] RabbitMQ initialized and exchanges verified');
    return { connection, channel };
  } catch (err) {
    logger.error('[Messaging] Failed to initialize RabbitMQ connection:', err);
    return { connection: null, channel: null };
  }
}

export function getChannel() {
  return channel;
}

export async function closeMessaging() {
  if (channel) {
    try {
      await channel.close();
    } catch (_) {}
    channel = null;
  }
  if (connection) {
    try {
      await connection.close();
    } catch (_) {}
    connection = null;
  }
}
