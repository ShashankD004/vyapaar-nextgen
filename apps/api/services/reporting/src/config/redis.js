import Redis from 'ioredis';
import { config } from './env.js';

let redisClient = null;

export function getRedisClient() {
  if (config.isTest) return null;
  if (!redisClient) {
    redisClient = new Redis(config.redis.url, {
      maxRetriesPerRequest: 2,
      enableOfflineQueue: false,
      lazyConnect: true
    });
    redisClient.on('error', () => {});
  }
  return redisClient;
}

export async function closeRedis() {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch (_e) {
      // Ignore
    } finally {
      redisClient = null;
    }
  }
}
