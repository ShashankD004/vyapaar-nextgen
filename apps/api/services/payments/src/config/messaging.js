import amqp from 'amqplib';
import { logger } from '@vyapaar/shared';
import { config } from './env.js';

let connection = null;
let channel = null;

export const EXCHANGE_NAME = 'vyapaar.events.topic';
export const DLX_EXCHANGE = 'vyapaar.events.dlx';
export const PAYMENTS_QUEUE = 'payments.events.queue';
export const PAYMENTS_DLQ = 'payments.events.dlq';

export async function connectRabbitMQ() {
  if (config.isTest) {
    return null;
  }
  if (channel) {
    return channel;
  }
  try {
    connection = await amqp.connect(config.rabbitmq.url);
    channel = await connection.createConfirmChannel();

    connection.on('error', (err) => {
      logger.warn(`RabbitMQ connection error: ${err.message}`);
      channel = null;
      connection = null;
    });
    connection.on('close', () => {
      logger.warn('RabbitMQ connection closed; outbox events will remain pending for retry.');
      channel = null;
      connection = null;
    });
    channel.on('error', (err) => {
      logger.warn(`RabbitMQ channel error: ${err.message}`);
      channel = null;
    });
    channel.on('close', () => {
      channel = null;
    });

    await channel.assertExchange(EXCHANGE_NAME, 'topic', { durable: true });
    await channel.assertExchange(DLX_EXCHANGE, 'topic', { durable: true });

    await channel.assertQueue(PAYMENTS_DLQ, { durable: true });
    await channel.bindQueue(PAYMENTS_DLQ, DLX_EXCHANGE, '#');

    await channel.assertQueue(PAYMENTS_QUEUE, {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': DLX_EXCHANGE,
        'x-dead-letter-routing-key': 'payments.dlq'
      }
    });

    // Bind relevant inbound lifecycle and financial events
    await channel.bindQueue(PAYMENTS_QUEUE, EXCHANGE_NAME, 'vyapaar.organization.#');
    await channel.bindQueue(PAYMENTS_QUEUE, EXCHANGE_NAME, 'vyapaar.membership.#');
    await channel.bindQueue(PAYMENTS_QUEUE, EXCHANGE_NAME, 'organization.#');
    await channel.bindQueue(PAYMENTS_QUEUE, EXCHANGE_NAME, 'membership.#');

    logger.info('Payments Service connected to RabbitMQ exchanges and queues successfully.');
    return channel;
  } catch (err) {
    logger.warn(`RabbitMQ connection skipped or unavailable: ${err.message}`);
    return null;
  }
}

export function getRabbitMQChannel() {
  return channel;
}

export async function closeRabbitMQ() {
  try {
    if (channel) await channel.close();
    if (connection) await connection.close();
  } catch (err) {
    // Ignore shutdown cleanup errors
  }
}
