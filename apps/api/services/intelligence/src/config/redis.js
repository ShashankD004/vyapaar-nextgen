import Redis from 'ioredis';
import { config } from './env.js';
import { logger } from '@vyapaar/shared';

let redisClient = null;
const memoryStore = new Map();

try {
  redisClient = new Redis(config.redis.url, {
    maxRetriesPerRequest: 1,
    retryStrategy: () => null,
    lazyConnect: true
  });

  redisClient.on('error', (err) => {
    logger.debug(`[Redis] Intelligence cache error: ${err.message}`);
  });
} catch (_e) {
  redisClient = null;
}

export const cache = {
  async get(key) {
    try {
      if (redisClient && redisClient.status === 'ready') {
        const val = await redisClient.get(key);
        return val ? JSON.parse(val) : null;
      }
    } catch (_e) {
      // fallback
    }
    const mem = memoryStore.get(key);
    if (!mem) return null;
    if (mem.expires && mem.expires < Date.now()) {
      memoryStore.delete(key);
      return null;
    }
    return mem.value;
  },

  async set(key, value, ttlSeconds = 300) {
    try {
      if (redisClient && redisClient.status === 'ready') {
        await redisClient.set(key, JSON.stringify(value), 'EX', ttlSeconds);
        return;
      }
    } catch (_e) {
      // fallback
    }
    memoryStore.set(key, {
      value,
      expires: ttlSeconds ? Date.now() + ttlSeconds * 1000 : null
    });
  },

  async del(key) {
    try {
      if (redisClient && redisClient.status === 'ready') {
        await redisClient.del(key);
      }
    } catch (_e) {
      // fallback
    }
    memoryStore.delete(key);
  }
};
