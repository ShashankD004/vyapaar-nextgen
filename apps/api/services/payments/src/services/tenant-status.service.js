import { redisClient } from '../config/redis.js';

class TenantStatusService {
  constructor() {
    this.suspendedOrgs = new Set();
    this.blockedMembers = new Map();
  }

  async suspendOrganization(organizationId) {
    if (!organizationId) return;
    this.suspendedOrgs.add(organizationId);
    if (redisClient) {
      try {
        await redisClient.set(`tenant:suspended:${organizationId}`, '1', 'EX', 86400);
      } catch (_err) {}
    }
  }

  async reactivateOrganization(organizationId) {
    if (!organizationId) return;
    this.suspendedOrgs.delete(organizationId);
    if (redisClient) {
      try {
        await redisClient.del(`tenant:suspended:${organizationId}`);
      } catch (_err) {}
    }
  }

  async isOrganizationSuspended(organizationId) {
    if (!organizationId) return false;
    if (this.suspendedOrgs.has(organizationId)) return true;
    if (redisClient) {
      try {
        const val = await redisClient.get(`tenant:suspended:${organizationId}`);
        return val === '1';
      } catch (_err) {}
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
    if (redisClient) {
      try {
        const redisKey = `tenant:member_blocked:${key}`;
        if (status === 'active') {
          await redisClient.del(redisKey);
        } else {
          await redisClient.set(redisKey, status, 'EX', 86400);
        }
      } catch (_err) {}
    }
  }

  async getBlockedMemberStatus(organizationId, userId) {
    if (!organizationId || !userId) return null;
    const key = `${organizationId}:${userId}`;
    if (this.blockedMembers.has(key)) {
      return this.blockedMembers.get(key);
    }
    if (redisClient) {
      try {
        return await redisClient.get(`tenant:member_blocked:${key}`);
      } catch (_err) {}
    }
    return null;
  }

  clear() {
    this.suspendedOrgs.clear();
    this.blockedMembers.clear();
  }
}

export const tenantStatusService = new TenantStatusService();
