import amqp from 'amqplib';
import { config } from './env.js';
import { logger } from '@vyapaar/shared';

let connection = null;
let channel = null;

export async function getRabbitChannel() {
  if (channel) return channel;

  try {
    connection = await amqp.connect(config.rabbitmq.url);
    channel = await connection.createChannel();
    await channel.assertExchange(config.rabbitmq.exchange, 'topic', { durable: true });
    logger.info('[Messaging] Connected to RabbitMQ exchange:', config.rabbitmq.exchange);
    return channel;
  } catch (err) {
    logger.warn('[Messaging] RabbitMQ unavailable, proceeding in mock/fallback mode:', err.message);
    return null;
  }
}

export async function closeRabbitMQ() {
  try {
    if (channel) await channel.close();
    if (connection) await connection.close();
  } catch {
    // ignore
  } finally {
    channel = null;
    connection = null;
  }
}
