import amqplib from 'amqplib';
import { config } from './env.js';

let connection = null;
let channel = null;

export async function getRabbitChannel() {
  if (config.isTest) {
    return null; // In unit tests, outbox/in-memory events are used
  }

  if (channel) {
    return channel;
  }

  try {
    connection = await Promise.race([
      amqplib.connect(config.rabbitmq.url),
      new Promise((_, reject) => setTimeout(() => reject(new Error('RabbitMQ connect timeout')), 1000))
    ]);
    channel = await connection.createChannel();

    await channel.assertExchange(config.rabbitmq.exchange, 'topic', {
      durable: true
    });

    connection.on('error', (err) => {
      console.error('[RabbitMQ] Connection error:', err.message);
      channel = null;
      connection = null;
    });

    connection.on('close', () => {
      console.warn('[RabbitMQ] Connection closed');
      channel = null;
      connection = null;
    });

    return channel;
  } catch (err) {
    console.warn(`[RabbitMQ] Warning: Unable to connect to RabbitMQ at ${config.rabbitmq.url}: ${err.message}`);
    return null;
  }
}

export async function closeRabbitMQ() {
  try {
    if (channel) {
      await channel.close();
      channel = null;
    }
    if (connection) {
      await connection.close();
      connection = null;
    }
  } catch {
    // Ignore close errors during shutdown
  }
}
