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
    await channel.assertExchange('vyapaar.events.dlx', 'topic', { durable: true });

    return channel;
  } catch (err) {
    logger.warn(`[RabbitMQ] Failed to connect: ${err.message}. Running in mock mode.`);
    return null;
  }
}

export async function closeRabbitMQ() {
  try {
    if (channel) await channel.close();
    if (connection) await connection.close();
  } catch (_e) {
    // Ignore close errors
  } finally {
    channel = null;
    connection = null;
  }
}
