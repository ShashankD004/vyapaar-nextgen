import Redis from 'ioredis';
import { env } from './env.js';

let redisClient = null;

export function getRedisClient() {
  if (process.env.NODE_ENV === 'test') return null;
  if (!redisClient) {
    redisClient = new Redis(env.redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 1
    });
    redisClient.on('error', () => {});
  }
  return redisClient;
}
