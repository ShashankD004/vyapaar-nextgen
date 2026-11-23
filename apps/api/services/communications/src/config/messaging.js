import amqplib from 'amqplib';
import { config } from './env.js';
import { logger } from '@vyapaar/shared';

let connection = null;
let channel = null;

export const TOPIC_EXCHANGE = 'vyapaar.events.topic';
export const DLX_EXCHANGE = 'vyapaar.events.dlx';
export const COMMUNICATIONS_QUEUE = 'communications.inbound.queue';
export const COMMUNICATIONS_DLQ = 'communications.inbound.dlq';

export async function connectMessaging() {
  if (config.isTest) {
    logger.info('[Messaging] Test environment active, mocking AMQP broker');
    return { connection: null, channel: null };
  }

  try {
    connection = await amqplib.connect(config.rabbitmq.url);
    channel = await connection.createChannel();

    await channel.assertExchange(TOPIC_EXCHANGE, 'topic', { durable: true });
    await channel.assertExchange(DLX_EXCHANGE, 'topic', { durable: true });

    await channel.assertQueue(COMMUNICATIONS_DLQ, { durable: true });
    await channel.bindQueue(COMMUNICATIONS_DLQ, DLX_EXCHANGE, '#');

    await channel.assertQueue(COMMUNICATIONS_QUEUE, {
      durable: true,
      deadLetterExchange: DLX_EXCHANGE,
      deadLetterRoutingKey: 'communications.failed'
    });

    // Inbound bindings for automated event triggers
    await channel.bindQueue(COMMUNICATIONS_QUEUE, TOPIC_EXCHANGE, 'invoice.*');
    await channel.bindQueue(COMMUNICATIONS_QUEUE, TOPIC_EXCHANGE, 'payment.*');
    await channel.bindQueue(COMMUNICATIONS_QUEUE, TOPIC_EXCHANGE, 'collection_case.*');
    await channel.bindQueue(COMMUNICATIONS_QUEUE, TOPIC_EXCHANGE, 'collection_promise.*');
    await channel.bindQueue(COMMUNICATIONS_QUEUE, TOPIC_EXCHANGE, 'organization.*');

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
    } catch (_err) {
      /* ignore */
    }
    channel = null;
  }
  if (connection) {
    try {
      await connection.close();
    } catch (_err) {
      /* ignore */
    }
    connection = null;
  }
}
