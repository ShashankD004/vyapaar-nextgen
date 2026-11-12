import Redis from 'ioredis';
import { config } from './env.js';

let redisClient = null;
let isConnected = false;

export function getRedisClient() {
  if (config.isTest) {
    return null;
  }

  if (!redisClient) {
    try {
      redisClient = new Redis(config.redis.url, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        retryStrategy: () => null, // Do not infinite retry in local dev if Redis not running
        enableOfflineQueue: false
      });

      redisClient.on('connect', () => {
        isConnected = true;
      });

      redisClient.on('error', (err) => {
        isConnected = false;
        if (config.logLevel === 'debug') {
          console.warn(`[Redis] Connection warning: ${err.message}`);
        }
      });

      redisClient.on('close', () => {
        isConnected = false;
      });

      redisClient.connect().catch(() => {
        isConnected = false;
      });
    } catch (_err) {
      isConnected = false;
      redisClient = null;
    }
  }

  return redisClient;
}

export function isRedisAvailable() {
  return isConnected && redisClient !== null;
}

export function closeRedis() {
  if (redisClient) {
    try {
      redisClient.disconnect();
    } catch (_err) {
      // ignore disconnect errors
    } finally {
      redisClient = null;
      isConnected = false;
    }
  }
}
