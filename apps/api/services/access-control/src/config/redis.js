import Redis from 'ioredis';
import { config } from './env.js';

let redisClient = null;
let isReady = false;

export function getRedisClient() {
  if (config.isTest) {
    return null;
  }

  if (redisClient) {
    return redisClient;
  }

  try {
    redisClient = new Redis(config.redis.url, {
      maxRetriesPerRequest: 1,
      retryStrategy(times) {
        if (times > 3) {
          return null; // Stop retrying after 3 attempts, fallback to DB
        }
        return Math.min(times * 200, 1000);
      },
      lazyConnect: true,
      enableOfflineQueue: false
    });

    redisClient.on('connect', () => {
      isReady = true;
    });

    redisClient.on('ready', () => {
      isReady = true;
    });

    redisClient.on('error', (err) => {
      isReady = false;
      // Log as warning rather than fatal crash - fallback to DB
      if (config.logLevel === 'debug') {
        console.warn(`[Redis] Cache warning (${config.redis.url}): ${err.message}. Operating in DB fallback mode.`);
      }
    });

    redisClient.on('close', () => {
      isReady = false;
    });

    // Initiate non-blocking connection
    redisClient.connect().catch(() => {
      isReady = false;
    });

    return redisClient;
  } catch (_err) {
    isReady = false;
    return null;
  }
}

export function isRedisAvailable() {
  return isReady && redisClient !== null && redisClient.status === 'ready';
}

export async function closeRedis() {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch {
      // Force disconnect if quit fails
      redisClient.disconnect();
    }
    redisClient = null;
    isReady = false;
  }
}
