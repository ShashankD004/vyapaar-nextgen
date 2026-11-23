import Redis from 'ioredis';
import { config } from './env.js';
import { logger } from '@vyapaar/shared';

let redisClient = null;

class MemoryRedisMock {
  constructor() {
    this.store = new Map();
  }

  async get(key) {
    return this.store.get(key) || null;
  }

  async set(key, value, _mode, _duration) {
    this.store.set(key, String(value));
    return 'OK';
  }

  async del(key) {
    return this.store.delete(key) ? 1 : 0;
  }

  async ping() {
    return 'PONG';
  }

  async quit() {
    this.store.clear();
    return 'OK';
  }
}

export function initRedis() {
  if (config.isTest) {
    redisClient = new MemoryRedisMock();
    return redisClient;
  }

  try {
    redisClient = new Redis(config.redis.url, {
      maxRetriesPerRequest: 3,
      retryStrategy(times) {
        if (times > 5) return null;
        return Math.min(times * 100, 3000);
      },
      lazyConnect: true
    });

    redisClient.on('error', (err) => {
      logger.warn('[Redis] Connection issue, using memory fallback:', err.message);
    });

    return redisClient;
  } catch (_err) {
    redisClient = new MemoryRedisMock();
    return redisClient;
  }
}

export function getRedisClient() {
  if (!redisClient) {
    return initRedis();
  }
  return redisClient;
}

export async function closeRedis() {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch (_err) {
      /* ignore */
    }
    redisClient = null;
  }
}
