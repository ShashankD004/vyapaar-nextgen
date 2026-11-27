import { getRedisClient } from '../config/redis.js';

const suspendedOrgs = new Set();
const blockedMembers = new Map();

export class TenantStatusService {
  async suspendOrganization(organizationId) {
    if (!organizationId) return;
    suspendedOrgs.add(organizationId);
    const redis = getRedisClient();
    if (redis && redis.status === 'ready') {
      await redis.set(`vyapaar:org_suspended:${organizationId}`, '1', 'EX', 86400).catch(() => {});
    }
  }

  async reactivateOrganization(organizationId) {
    if (!organizationId) return;
    suspendedOrgs.delete(organizationId);
    const redis = getRedisClient();
    if (redis && redis.status === 'ready') {
      await redis.del(`vyapaar:org_suspended:${organizationId}`).catch(() => {});
    }
  }

  async isOrganizationSuspended(organizationId) {
    if (!organizationId) return false;
    if (suspendedOrgs.has(organizationId)) return true;
    const redis = getRedisClient();
    if (redis && redis.status === 'ready') {
      const val = await redis.get(`vyapaar:org_suspended:${organizationId}`).catch(() => null);
      if (val === '1') {
        suspendedOrgs.add(organizationId);
        return true;
      }
    }
    return false;
  }

  async setMemberStatus(organizationId, userId, status) {
    if (!organizationId || !userId) return;
    const key = `${organizationId}:${userId}`;
    if (status === 'removed' || status === 'suspended') {
      blockedMembers.set(key, status);
    } else {
      blockedMembers.delete(key);
    }
  }

  async getBlockedMemberStatus(organizationId, userId) {
    if (!organizationId || !userId) return null;
    return blockedMembers.get(`${organizationId}:${userId}`) || null;
  }
}

export const tenantStatusService = new TenantStatusService();
