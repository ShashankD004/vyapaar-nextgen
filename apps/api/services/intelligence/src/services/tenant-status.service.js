import { cache } from '../config/redis.js';

export const TenantStatusService = {
  async isSuspended(organizationId) {
    const key = `org:suspended:${organizationId}`;
    const cached = await cache.get(key);
    return Boolean(cached);
  },

  async setSuspended(organizationId, suspended = true) {
    const key = `org:suspended:${organizationId}`;
    if (suspended) {
      await cache.set(key, true, 86400);
    } else {
      await cache.del(key);
    }
  }
};
