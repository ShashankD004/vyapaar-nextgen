import { getRedisClient, isRedisAvailable } from '../config/redis.js';
import { config } from '../config/env.js';

export class CacheService {
  constructor() {
    // In-memory fallback store used in tests or when Redis is offline
    this.memoryStore = new Map();
    this.keyExpirations = new Map();
  }

  getCacheKey(organizationId, userId) {
    return `perms:${organizationId}:${userId}`;
  }

  async getPermissions(organizationId, userId) {
    const key = this.getCacheKey(organizationId, userId);

    if (isRedisAvailable()) {
      try {
        const client = getRedisClient();
        const data = await client.get(key);
        if (data) {
          return JSON.parse(data);
        }
      } catch (err) {
        if (config.logLevel === 'debug') {
          console.warn(`[CacheService] Redis get error: ${err.message}. Falling back to memory/DB.`);
        }
      }
    }

    // Memory fallback
    if (this.memoryStore.has(key)) {
      const exp = this.keyExpirations.get(key);
      if (exp && exp < Date.now()) {
        this.memoryStore.delete(key);
        this.keyExpirations.delete(key);
        return null;
      }
      return this.memoryStore.get(key);
    }

    return null;
  }

  async setPermissions(organizationId, userId, permissionsArray, ttlSec = config.redis.permissionTtlSec) {
    const key = this.getCacheKey(organizationId, userId);
    const serialized = JSON.stringify(permissionsArray);

    if (isRedisAvailable()) {
      try {
        const client = getRedisClient();
        await client.setex(key, ttlSec, serialized);
      } catch (err) {
        if (config.logLevel === 'debug') {
          console.warn(`[CacheService] Redis setex error: ${err.message}`);
        }
      }
    }

    // Always keep memory fallback updated
    this.memoryStore.set(key, permissionsArray);
    this.keyExpirations.set(key, Date.now() + ttlSec * 1000);
  }

  async invalidateUser(organizationId, userId) {
    const key = this.getCacheKey(organizationId, userId);

    if (isRedisAvailable()) {
      try {
        const client = getRedisClient();
        await client.del(key);
      } catch (err) {
        if (config.logLevel === 'debug') {
          console.warn(`[CacheService] Redis del error: ${err.message}`);
        }
      }
    }

    this.memoryStore.delete(key);
    this.keyExpirations.delete(key);
  }

  async invalidate(organizationId, userId) {
    return this.invalidateUser(organizationId, userId);
  }

  async invalidateOrganization(organizationId) {
    if (isRedisAvailable()) {
      try {
        const client = getRedisClient();
        const pattern = `perms:${organizationId}:*`;
        const keys = await client.keys(pattern);
        if (keys.length > 0) {
          await client.del(keys);
        }
      } catch (err) {
        if (config.logLevel === 'debug') {
          console.warn(`[CacheService] Redis pattern del error: ${err.message}`);
        }
      }
    }

    // Clean memory cache
    const prefix = `perms:${organizationId}:`;
    for (const key of this.memoryStore.keys()) {
      if (key.startsWith(prefix)) {
        this.memoryStore.delete(key);
        this.keyExpirations.delete(key);
      }
    }
  }

  async clearAll() {
    if (isRedisAvailable()) {
      try {
        const client = getRedisClient();
        const keys = await client.keys('perms:*');
        if (keys.length > 0) {
          await client.del(keys);
        }
      } catch (_err) {
        // ignore
      }
    }
    this.memoryStore.clear();
    this.keyExpirations.clear();
  }

  clear() {
    this.memoryStore.clear();
    this.keyExpirations.clear();
  }
}

export const cacheService = new CacheService();
