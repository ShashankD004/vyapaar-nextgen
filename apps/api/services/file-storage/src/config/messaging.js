import amqplib from 'amqplib';
import { createLogger } from '@vyapaar/shared';
import { env } from './env.js';

const logger = createLogger('file-storage-messaging');
export const EXCHANGE_NAME = 'vyapaar.events.topic';

let connection = null;
let channel = null;

export async function connectMessaging() {
  if (process.env.NODE_ENV === 'test') return null;
  try {
    connection = await amqplib.connect(env.rabbitmqUrl);
    channel = await connection.createConfirmChannel();
    await channel.assertExchange(EXCHANGE_NAME, 'topic', { durable: true });
    return channel;
  } catch (err) {
    logger.warn({ err: err.message }, 'RabbitMQ unavailable, running in degraded outbox mode');
    return null;
  }
}

export function getChannel() {
  return channel;
}

export async function closeMessaging() {
  try {
    if (channel) await channel.close();
    if (connection) await connection.close();
  } catch {
    // ignore close errors
  } finally {
    channel = null;
    connection = null;
  }
}
