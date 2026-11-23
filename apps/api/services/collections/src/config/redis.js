import Redis from 'ioredis';
import { config } from './env.js';
import { logger } from '@vyapaar/shared';

let redisClient = null;

class InMemoryCache {
  constructor() {
    this.store = new Map();
  }

  async get(key) {
    const item = this.store.get(key);
    if (!item) return null;
    if (item.expires && Date.now() > item.expires) {
      this.store.delete(key);
      return null;
    }
    return item.value;
  }

  async set(key, value, mode, duration) {
    let expires = null;
    if (mode === 'EX' && duration) {
      expires = Date.now() + duration * 1000;
    }
    this.store.set(key, { value, expires });
    return 'OK';
  }

  async del(key) {
    this.store.delete(key);
    return 1;
  }

  async flushall() {
    this.store.clear();
    return 'OK';
  }
}

export function getRedisClient() {
  if (config.isTest) {
    if (!redisClient) {
      redisClient = new InMemoryCache();
    }
    return redisClient;
  }

  if (!redisClient) {
    try {
      redisClient = new Redis(config.redis.url, {
        maxRetriesPerRequest: 3,
        retryStrategy(times) {
          if (times > 5) return null;
          return Math.min(times * 100, 2000);
        }
      });

      redisClient.on('error', (err) => {
        logger.warn('[Redis] Connection error, using in-memory cache:', err.message);
      });
    } catch (err) {
      logger.warn('[Redis] Client initialization failed, using in-memory cache fallback:', err.message);
      redisClient = new InMemoryCache();
    }
  }

  return redisClient;
}
