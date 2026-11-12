import Redis from 'ioredis';
import { config } from './env.js';

let redisClient = null;
let redisAvailable = false;

export function getRedisClient() {
  if (config.isTest) {
    return null;
  }

  if (!redisClient) {
    try {
      redisClient = new Redis(config.redis.url, {
        maxRetriesPerRequest: 2,
        enableReadyCheck: true,
        lazyConnect: true,
        retryStrategy(times) {
          if (times > 3) return null;
          return Math.min(times * 200, 1000);
        }
      });

      redisClient.on('ready', () => {
        redisAvailable = true;
      });

      redisClient.on('error', () => {
        redisAvailable = false;
      });

      redisClient.connect().catch(() => {
        redisAvailable = false;
      });
    } catch (_err) {
      redisAvailable = false;
      redisClient = null;
    }
  }

  return redisClient;
}

export function isRedisAvailable() {
  return redisAvailable && redisClient !== null && redisClient.status === 'ready';
}

export async function closeRedis() {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch (_err) {
      redisClient.disconnect();
    } finally {
      redisClient = null;
      redisAvailable = false;
    }
  }
}
