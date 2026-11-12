import { getRedisClient, isRedisAvailable } from '../config/redis.js';

/**
 * Tracks suspended organizations and suspended/removed organization members
 * to enforce immediate tenant access blocks without direct cross-DB queries.
 */
class TenantStatusService {
  constructor() {
    this.suspendedOrgs = new Set();
    this.blockedMembers = new Map(); // Map<`${orgId}:${userId}`, string>
  }

  async suspendOrganization(organizationId) {
    if (!organizationId) return;
    this.suspendedOrgs.add(organizationId);
    if (isRedisAvailable()) {
      try {
        await getRedisClient().set(`tenant:suspended:${organizationId}`, '1');
      } catch (_err) {
        // fallback to local memory store
      }
    }
  }

  async reactivateOrganization(organizationId) {
    if (!organizationId) return;
    this.suspendedOrgs.delete(organizationId);
    if (isRedisAvailable()) {
      try {
        await getRedisClient().del(`tenant:suspended:${organizationId}`);
      } catch (_err) {
        // fallback to local memory store
      }
    }
  }

  async isOrganizationSuspended(organizationId) {
    if (!organizationId) return false;
    if (this.suspendedOrgs.has(organizationId)) {
      return true;
    }
    if (isRedisAvailable()) {
      try {
        const val = await getRedisClient().get(`tenant:suspended:${organizationId}`);
        return val === '1';
      } catch (_err) {
        // ignore
      }
    }
    return false;
  }

  async setMemberStatus(organizationId, userId, status) {
    if (!organizationId || !userId) return;
    const key = `${organizationId}:${userId}`;
    if (status === 'active') {
      this.blockedMembers.delete(key);
    } else {
      this.blockedMembers.set(key, status);
    }
    if (isRedisAvailable()) {
      try {
        const redisKey = `tenant:member_blocked:${key}`;
        if (status === 'active') {
          await getRedisClient().del(redisKey);
        } else {
          await getRedisClient().set(redisKey, status);
        }
      } catch (_err) {
        // ignore
      }
    }
  }

  async getBlockedMemberStatus(organizationId, userId) {
    if (!organizationId || !userId) return null;
    const key = `${organizationId}:${userId}`;
    if (this.blockedMembers.has(key)) {
      return this.blockedMembers.get(key);
    }
    if (isRedisAvailable()) {
      try {
        const val = await getRedisClient().get(`tenant:member_blocked:${key}`);
        if (val) return val;
      } catch (_err) {
        // ignore
      }
    }
    return null;
  }

  clear() {
    this.suspendedOrgs.clear();
    this.blockedMembers.clear();
  }
}

export const tenantStatusService = new TenantStatusService();
