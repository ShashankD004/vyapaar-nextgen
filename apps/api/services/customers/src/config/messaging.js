import amqplib from 'amqplib';
import { config } from './env.js';

let connection = null;
let channel = null;

export async function connectRabbitMQ() {
  if (config.isTest) {
    return null;
  }

  if (channel) {
    return channel;
  }

  try {
    connection = await amqplib.connect(config.rabbitmq.url);
    channel = await connection.createConfirmChannel();

    // Assert main domain topic exchange & dead-letter exchange
    await channel.assertExchange('vyapaar.events.topic', 'topic', { durable: true });
    await channel.assertExchange('vyapaar.events.dlx', 'topic', { durable: true });

    connection.on('error', (err) => {
      console.error('[RabbitMQ] Connection error:', err.message);
      channel = null;
      connection = null;
    });

    connection.on('close', () => {
      channel = null;
      connection = null;
    });

    return channel;
  } catch (err) {
    console.warn(`[RabbitMQ] Failed to connect: ${err.message}. Event publishing will queue in transactional outbox.`);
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
  } catch (_err) {
    // Ignore close errors during process shutdown
  } finally {
    channel = null;
    connection = null;
  }
}
