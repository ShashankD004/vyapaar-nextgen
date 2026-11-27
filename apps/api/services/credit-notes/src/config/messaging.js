import amqp from 'amqplib';
import { config } from './env.js';

let connection = null;
let channel = null;

export async function getRabbitMQChannel() {
  if (config.isTest) {
    return {
      assertExchange: async () => {},
      assertQueue: async () => ({ queue: 'test-queue' }),
      bindQueue: async () => {},
      publish: () => true,
      consume: async () => ({ consumerTag: 'test-tag' }),
      ack: () => {},
      nack: () => {}
    };
  }

  if (channel) return channel;

  try {
    connection = await amqp.connect(config.rabbitmq.url);
    channel = await connection.createChannel();
    await channel.assertExchange(config.rabbitmq.exchange, 'topic', { durable: true });
    return channel;
  } catch (err) {
    console.warn('[CreditNotes][RabbitMQ] Warning: connection unavailable, using fallback', err.message);
    return {
      assertExchange: async () => {},
      assertQueue: async () => ({ queue: 'fallback-queue' }),
      bindQueue: async () => {},
      publish: () => false,
      consume: async () => {},
      ack: () => {},
      nack: () => {}
    };
  }
}

export async function closeRabbitMQ() {
  try {
    if (channel) await channel.close();
    if (connection) await connection.close();
  } catch (_e) {
    // Ignored during shutdown
  } finally {
    channel = null;
    connection = null;
  }
}
