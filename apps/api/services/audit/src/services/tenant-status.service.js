import { getRedisClient } from '../config/redis.js';

export class TenantStatusService {
  static async isSuspended(orgId) {
    if (!orgId) return false;
    const redis = getRedisClient();
    const val = await redis.get(`org:suspended:${orgId}`);
    return val === 'true';
  }

  static async setSuspended(orgId, suspended = true) {
    if (!orgId) return;
    const redis = getRedisClient();
    if (suspended) {
      await redis.set(`org:suspended:${orgId}`, 'true');
    } else {
      await redis.del(`org:suspended:${orgId}`);
    }
  }
}
