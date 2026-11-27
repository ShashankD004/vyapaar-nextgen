import { Op } from 'sequelize';
import { AppError } from '@vyapaar/shared';
import { env } from '../config/env.js';
import { FileRecord, UploadSession } from '../models/index.js';

let customQuotaProvider = null;

export function setQuotaProviderForTest(fn) {
  customQuotaProvider = fn;
}

export async function getOrganizationStorageQuota(organizationId, authHeader) {
  if (customQuotaProvider) {
    return customQuotaProvider(organizationId);
  }

  if (authHeader) {
    try {
      const res = await fetch(`${env.subscriptionsServiceUrl}/api/v1/subscriptions/usage/storage_bytes`, {
        headers: {
          Authorization: authHeader,
          'x-organization-id': organizationId
        }
      });
      if (res.ok) {
        const body = await res.json();
        const limitBytes = body?.data?.limitValue;
        if (limitBytes !== undefined && limitBytes !== null) {
          return { quotaBytes: Number(limitBytes), unlimited: limitBytes === -1 };
        }
      }
    } catch {
      // Fallback safely to configured default quota if Subscriptions service is unreachable
    }
  }

  return { quotaBytes: env.defaultQuotaBytes, unlimited: false };
}

export async function calculateOrganizationStorageUsage(organizationId, transaction) {
  const availableRows = await FileRecord.findAll({
    where: {
      organizationId,
      status: { [Op.in]: ['AVAILABLE', 'UPLOADED', 'VALIDATING', 'ARCHIVED'] }
    },
    attributes: ['fileSize'],
    transaction
  });

  const pendingSessions = await UploadSession.findAll({
    where: {
      organizationId,
      status: 'PENDING',
      expiresAt: { [Op.gt]: new Date() }
    },
    attributes: ['reservedBytes'],
    transaction
  });

  const committedBytes = availableRows.reduce((sum, r) => sum + Number(r.fileSize || 0), 0);
  const reservedBytes = pendingSessions.reduce((sum, s) => sum + Number(s.reservedBytes || 0), 0);
  return { committedBytes, reservedBytes, totalBytes: committedBytes + reservedBytes };
}

export async function enforceStorageQuota(organizationId, incomingBytes, authHeader, transaction) {
  const quota = await getOrganizationStorageQuota(organizationId, authHeader);
  if (quota.unlimited) return quota;

  const usage = await calculateOrganizationStorageUsage(organizationId, transaction);
  if (usage.totalBytes + Number(incomingBytes) > quota.quotaBytes) {
    throw new AppError(
      `Organization storage quota exceeded (${usage.totalBytes + Number(incomingBytes)} > ${quota.quotaBytes} bytes)`,
      413,
      'STORAGE_QUOTA_EXCEEDED'
    );
  }
  return { ...quota, ...usage };
}
