import Redis from 'ioredis';
import { config } from './env.js';
import { logger } from '@vyapaar/shared';

class MemoryRedisFallback {
  constructor() {
    this.store = new Map();
  }
  async get(key) {
    return this.store.get(key) || null;
  }
  async set(key, value, mode, duration) {
    this.store.set(key, value);
    if (duration) {
      setTimeout(() => this.store.delete(key), duration * 1000);
    }
    return 'OK';
  }
  async del(key) {
    return this.store.delete(key) ? 1 : 0;
  }
  async flushall() {
    this.store.clear();
    return 'OK';
  }
  async quit() {
    return 'OK';
  }
}

let redisClient = null;

export function getRedisClient() {
  if (redisClient) return redisClient;

  if (process.env.NODE_ENV === 'test' || !process.env.REDIS_URL) {
    redisClient = new MemoryRedisFallback();
    return redisClient;
  }

  try {
    redisClient = new Redis(config.redis.url, {
      maxRetriesPerRequest: 1,
      retryStrategy: () => null
    });
    redisClient.on('error', (err) => {
      logger.warn('[Redis] Connection failed, switching to in-memory fallback:', err.message);
      redisClient = new MemoryRedisFallback();
    });
  } catch {
    redisClient = new MemoryRedisFallback();
  }

  return redisClient;
}
