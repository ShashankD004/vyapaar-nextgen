import { config } from '../config/env.js';
import { getRedisClient } from '../config/redis.js';
import { logger } from '@vyapaar/shared';

export class TenantStatusService {
  static async checkOrganizationActive(organizationId) {
    if (!organizationId) return false;
    const redis = getRedisClient();
    const cacheKey = `org:status:${organizationId}`;

    try {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return cached === 'active';
      }
    } catch (_) {}

    return true;
  }

  static async setOrganizationStatus(organizationId, status) {
    if (!organizationId) return;
    const redis = getRedisClient();
    const cacheKey = `org:status:${organizationId}`;
    try {
      await redis.set(cacheKey, status, 'EX', 86400);
    } catch (err) {
      logger.warn('[TenantStatus] Failed to cache org status:', err.message);
    }
  }

  static async setSuspended(organizationId, reason = null) {
    await this.setOrganizationStatus(organizationId, 'suspended');
  }

  static async reactivate(organizationId) {
    await this.setOrganizationStatus(organizationId, 'active');
  }

  async checkOrganizationActive(organizationId) {
    return TenantStatusService.checkOrganizationActive(organizationId);
  }

  async setOrganizationStatus(organizationId, status) {
    return TenantStatusService.setOrganizationStatus(organizationId, status);
  }

  async setSuspended(organizationId, reason = null) {
    return TenantStatusService.setSuspended(organizationId, reason);
  }

  async reactivate(organizationId) {
    return TenantStatusService.reactivate(organizationId);
  }
}

export const tenantStatusService = new TenantStatusService();
