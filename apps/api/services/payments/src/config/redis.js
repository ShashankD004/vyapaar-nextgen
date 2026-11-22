import Redis from 'ioredis';
import { logger } from '@vyapaar/shared';
import { config } from './env.js';

class InMemoryCache {
  constructor() {
    this.store = new Map();
  }
  async get(key) {
    return this.store.get(key) || null;
  }
  async set(key, val, mode, ttl) {
    this.store.set(key, val);
    if (mode === 'EX' && ttl) {
      setTimeout(() => this.store.delete(key), ttl * 1000);
    }
    return 'OK';
  }
  async del(key) {
    return this.store.delete(key) ? 1 : 0;
  }
  async ping() {
    return 'PONG';
  }
}

let redisClient = null;

if (config.isTest) {
  redisClient = new InMemoryCache();
} else {
  try {
    redisClient = new Redis(config.redis.url, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      retryStrategy: () => null
    });
    redisClient.on('error', (err) => {
      logger.warn(`Payments Redis fallback active: ${err.message}`);
    });
    redisClient.connect().catch(() => {});
  } catch (err) {
    redisClient = new InMemoryCache();
  }
}

export { redisClient };
