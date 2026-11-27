import { randomUUID, createHash } from 'crypto';
import { AppError } from '@vyapaar/shared';
import { env } from '../config/env.js';
import {
  sequelize,
  PlatformAdminProfile,
  OrganizationAdminAction,
  PlatformFeatureFlag,
  PlatformFeatureFlagVersion,
  PlatformConfiguration,
  PlatformConfigurationVersion,
  PlatformSupportCase,
  PlatformSupportNote,
  PlatformBreakGlassRequest,
  PlatformSecurityIncident
} from '../models/index.js';
import { PLATFORM_EVENTS } from '../events/platform.events.js';
import { recordOutboxEvent } from '../events/platform.publisher.js';

let customOrgAdapter = null;
let customSubAdapter = null;
let customHealthFetcher = null;

export function setOrganizationAdapterForTest(fn) {
  customOrgAdapter = fn;
}
export function setSubscriptionAdapterForTest(fn) {
  customSubAdapter = fn;
}
export function setHealthFetcherForTest(fn) {
  customHealthFetcher = fn;
}

export async function listOrganizations(authHeader, query = '') {
  if (customOrgAdapter) return customOrgAdapter({ action: 'list', query });
  const res = await fetch(`${env.organizationsServiceUrl}/api/v1/organizations?q=${encodeURIComponent(query)}`, {
    headers: { Authorization: authHeader }
  });
  if (!res.ok) throw new AppError('Failed to retrieve organizations from Organizations Service', 502, 'UPSTREAM_ERROR');
  const body = await res.json();
  return body?.data || [];
}

export async function suspendOrganization({ organizationId, reason, actorAdminId, authHeader }) {
  if (!reason || reason.trim().length < 5) {
    throw new AppError('Suspension reason (min 5 chars) is mandatory', 400, 'REASON_REQUIRED');
  }
  let upstreamSynced = false;
  if (customOrgAdapter) {
    await customOrgAdapter({ action: 'suspend', organizationId, reason });
    upstreamSynced = true;
  } else {
    const res = await fetch(`${env.organizationsServiceUrl}/api/v1/organizations/${organizationId}/suspend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: authHeader },
      body: JSON.stringify({ reason })
    });
    if (!res.ok) throw new AppError(`Organizations service rejected suspension (${res.status})`, 502, 'UPSTREAM_REJECTED');
    upstreamSynced = true;
  }

  return sequelize.transaction(async (transaction) => {
    const action = await OrganizationAdminAction.create(
      {
        organizationId,
        actionType: 'SUSPEND',
        reason: reason.trim(),
        actorAdminId,
        previousStatus: 'ACTIVE',
        newStatus: 'SUSPENDED',
        upstreamSynced
      },
      { transaction }
    );
    await recordOutboxEvent({
      aggregateType: 'organization',
      aggregateId: organizationId,
      eventType: PLATFORM_EVENTS.ORG_SUSPENDED,
      data: { organizationId, reason: reason.trim(), actorAdminId },
      transaction
    });
    return action;
  });
}

export async function reactivateOrganization({ organizationId, reason, actorAdminId, authHeader }) {
  if (!reason || reason.trim().length < 5) {
    throw new AppError('Reactivation reason (min 5 chars) is mandatory', 400, 'REASON_REQUIRED');
  }
  let upstreamSynced = false;
  if (customOrgAdapter) {
    await customOrgAdapter({ action: 'reactivate', organizationId, reason });
    upstreamSynced = true;
  } else {
    const res = await fetch(`${env.organizationsServiceUrl}/api/v1/organizations/${organizationId}/reactivate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: authHeader },
      body: JSON.stringify({ reason })
    });
    if (!res.ok) throw new AppError(`Organizations service rejected reactivation (${res.status})`, 502, 'UPSTREAM_REJECTED');
    upstreamSynced = true;
  }

  return sequelize.transaction(async (transaction) => {
    const action = await OrganizationAdminAction.create(
      {
        organizationId,
        actionType: 'REACTIVATE',
        reason: reason.trim(),
        actorAdminId,
        previousStatus: 'SUSPENDED',
        newStatus: 'ACTIVE',
        upstreamSynced
      },
      { transaction }
    );
    await recordOutboxEvent({
      aggregateType: 'organization',
      aggregateId: organizationId,
      eventType: PLATFORM_EVENTS.ORG_REACTIVATED,
      data: { organizationId, reason: reason.trim(), actorAdminId },
      transaction
    });
    return action;
  });
}

export async function listSubscriptionPlans(authHeader) {
  if (customSubAdapter) return customSubAdapter({ action: 'plans' });
  const res = await fetch(`${env.subscriptionsServiceUrl}/api/v1/subscriptions/admin/plans`, {
    headers: { Authorization: authHeader }
  });
  if (!res.ok) throw new AppError('Failed to fetch plans from Subscriptions Service', 502, 'UPSTREAM_ERROR');
  const body = await res.json();
  return body?.data || [];
}

export function evaluateFeatureFlagDeterministic(flag, { organizationId, environment = 'production' }) {
  if (!flag.isEnabled) return false;
  if (Array.isArray(flag.targetEnvironments) && flag.targetEnvironments.length > 0) {
    if (!flag.targetEnvironments.includes(environment)) return false;
  }
  const now = new Date();
  if (flag.activeFrom && new Date(flag.activeFrom) > now) return false;
  if (flag.expiresAt && new Date(flag.expiresAt) < now) return false;
  if (Array.isArray(flag.targetOrganizations) && flag.targetOrganizations.includes(organizationId)) {
    return true;
  }
  const pct = Number(flag.rolloutPercent || 0);
  if (pct >= 100) return true;
  if (pct <= 0) return false;
  const hash = createHash('sha256').update(`${flag.flagKey}:${organizationId}`).digest();
  const bucket = hash.readUInt16BE(0) % 100;
  return bucket < pct;
}

export async function createOrUpdateFeatureFlag(payload, actorAdminId) {
  return sequelize.transaction(async (transaction) => {
    const existing = await PlatformFeatureFlag.findOne({ where: { flagKey: payload.flagKey }, transaction });
    if (!existing) {
      const flag = await PlatformFeatureFlag.create(
        {
          flagKey: payload.flagKey,
          name: payload.name,
          description: payload.description || null,
          isEnabled: Boolean(payload.isEnabled),
          rolloutPercent: Number(payload.rolloutPercent ?? 0),
          targetOrganizations: payload.targetOrganizations || [],
          targetEnvironments: payload.targetEnvironments || ['production', 'staging', 'development'],
          version: 1,
          updatedBy: actorAdminId
        },
        { transaction }
      );
      await PlatformFeatureFlagVersion.create(
        { flagId: flag.id, version: 1, snapshot: flag.toJSON(), changedBy: actorAdminId, reason: 'Initial creation' },
        { transaction }
      );
      return flag;
    }

    const nextVer = Number(existing.version) + 1;
    await existing.update(
      {
        name: payload.name ?? existing.name,
        description: payload.description ?? existing.description,
        isEnabled: payload.isEnabled !== undefined ? Boolean(payload.isEnabled) : existing.isEnabled,
        rolloutPercent: payload.rolloutPercent !== undefined ? Number(payload.rolloutPercent) : existing.rolloutPercent,
        targetOrganizations: payload.targetOrganizations ?? existing.targetOrganizations,
        targetEnvironments: payload.targetEnvironments ?? existing.targetEnvironments,
        version: nextVer,
        updatedBy: actorAdminId
      },
      { transaction }
    );
    await PlatformFeatureFlagVersion.create(
      { flagId: existing.id, version: nextVer, snapshot: existing.toJSON(), changedBy: actorAdminId, reason: payload.reason || 'Updated' },
      { transaction }
    );
    await recordOutboxEvent({
      aggregateType: 'feature_flag',
      aggregateId: existing.id,
      eventType: PLATFORM_EVENTS.FEATURE_FLAG_UPDATED,
      data: { flagKey: existing.flagKey, version: nextVer, isEnabled: existing.isEnabled },
      transaction
    });
    return existing;
  });
}

export async function rollbackFeatureFlag(flagId, targetVersion, actorAdminId) {
  const flag = await PlatformFeatureFlag.findByPk(flagId);
  if (!flag) throw new AppError('Feature flag not found', 404, 'FLAG_NOT_FOUND');
  const ver = await PlatformFeatureFlagVersion.findOne({ where: { flagId, version: targetVersion } });
  if (!ver) throw new AppError(`Version ${targetVersion} not found`, 404, 'VERSION_NOT_FOUND');

  const snap = ver.snapshot;
  const nextVer = Number(flag.version) + 1;
  await flag.update({
    isEnabled: snap.isEnabled,
    rolloutPercent: snap.rolloutPercent,
    targetOrganizations: snap.targetOrganizations,
    targetEnvironments: snap.targetEnvironments,
    version: nextVer,
    updatedBy: actorAdminId
  });
  await PlatformFeatureFlagVersion.create({
    flagId: flag.id,
    version: nextVer,
    snapshot: flag.toJSON(),
    changedBy: actorAdminId,
    reason: `Rollback to version ${targetVersion}`
  });
  return flag;
}

export function sanitizeConfigurationRecord(rec) {
  const obj = rec.toJSON ? rec.toJSON() : { ...rec };
  if (obj.isSecret) {
    obj.value = '********';
  }
  return obj;
}

export async function upsertConfiguration(configKey, payload, actorAdminId) {
  return sequelize.transaction(async (transaction) => {
    const existing = await PlatformConfiguration.findOne({ where: { configKey }, transaction });
    if (!existing) {
      const cfg = await PlatformConfiguration.create(
        {
          configKey,
          category: payload.category || 'general',
          scope: payload.scope || 'platform',
          valueType: payload.valueType || 'string',
          value: payload.value,
          isSecret: Boolean(payload.isSecret),
          description: payload.description || null,
          version: 1,
          updatedBy: actorAdminId
        },
        { transaction }
      );
      await PlatformConfigurationVersion.create(
        {
          configurationId: cfg.id,
          version: 1,
          value: cfg.isSecret ? '********' : cfg.value,
          changedBy: actorAdminId,
          reason: 'Initial set'
        },
        { transaction }
      );
      return sanitizeConfigurationRecord(cfg);
    }

    const nextVer = Number(existing.version) + 1;
    await existing.update(
      {
        value: payload.value,
        description: payload.description ?? existing.description,
        version: nextVer,
        updatedBy: actorAdminId
      },
      { transaction }
    );
    await PlatformConfigurationVersion.create(
      {
        configurationId: existing.id,
        version: nextVer,
        value: existing.isSecret ? '********' : payload.value,
        changedBy: actorAdminId,
        reason: payload.reason || 'Updated'
      },
      { transaction }
    );
    await recordOutboxEvent({
      aggregateType: 'configuration',
      aggregateId: existing.id,
      eventType: PLATFORM_EVENTS.CONFIG_UPDATED,
      data: { configKey, version: nextVer, scope: existing.scope },
      transaction
    });
    return sanitizeConfigurationRecord(existing);
  });
}

export async function createBreakGlassRequest({ targetOrganizationId, requestedByAdminId, reason, scope, expiresInMinutes = 60 }) {
  if (!reason || !scope) throw new AppError('Break-glass reason and scope are mandatory', 400, 'VALIDATION_ERROR');
  const expiresAt = new Date(Date.now() + Number(expiresInMinutes) * 60 * 1000);
  const reqRecord = await PlatformBreakGlassRequest.create({
    targetOrganizationId,
    requestedByAdminId,
    reason,
    scope,
    status: 'PENDING',
    expiresAt
  });
  await recordOutboxEvent({
    aggregateType: 'break_glass',
    aggregateId: reqRecord.id,
    eventType: PLATFORM_EVENTS.BREAK_GLASS_REQUESTED,
    data: { requestId: reqRecord.id, targetOrganizationId, scope, requestedByAdminId }
  });
  return reqRecord;
}

export async function approveBreakGlassRequest(requestId, approverAdminId) {
  const reqRecord = await PlatformBreakGlassRequest.findByPk(requestId);
  if (!reqRecord) throw new AppError('Break-glass request not found', 404, 'REQUEST_NOT_FOUND');
  if (reqRecord.requestedByAdminId === approverAdminId) {
    throw new AppError('Break-glass requester cannot approve their own request', 403, 'SELF_APPROVAL_FORBIDDEN');
  }
  if (new Date(reqRecord.expiresAt) < new Date()) {
    await reqRecord.update({ status: 'EXPIRED' });
    throw new AppError('Break-glass request has already expired', 410, 'BREAK_GLASS_EXPIRED');
  }
  if (reqRecord.status !== 'PENDING') {
    throw new AppError(`Cannot approve break-glass request in status ${reqRecord.status}`, 409, 'INVALID_STATE');
  }
  await reqRecord.update({ status: 'APPROVED', approvedByAdminId: approverAdminId, approvedAt: new Date() });
  await recordOutboxEvent({
    aggregateType: 'break_glass',
    aggregateId: reqRecord.id,
    eventType: PLATFORM_EVENTS.BREAK_GLASS_APPROVED,
    data: { requestId: reqRecord.id, approvedByAdminId: approverAdminId }
  });
  return reqRecord;
}

export async function validateActiveBreakGlass(requestId, requiredScope) {
  const reqRecord = await PlatformBreakGlassRequest.findByPk(requestId);
  if (!reqRecord) throw new AppError('Break-glass request not found', 404, 'REQUEST_NOT_FOUND');
  if (reqRecord.status !== 'APPROVED') {
    throw new AppError(`Break-glass access not active (${reqRecord.status})`, 403, 'BREAK_GLASS_NOT_APPROVED');
  }
  if (new Date(reqRecord.expiresAt) < new Date()) {
    await reqRecord.update({ status: 'EXPIRED' });
    throw new AppError('Break-glass access has expired', 403, 'BREAK_GLASS_EXPIRED');
  }
  if (requiredScope && reqRecord.scope !== requiredScope) {
    throw new AppError('Break-glass access cannot exceed approved scope', 403, 'SCOPE_EXCEEDED');
  }
  return reqRecord;
}

export async function checkPlatformServicesHealth() {
  const targets = [
    { name: 'gateway', url: 'http://localhost:4000/health' },
    { name: 'auth', url: 'http://localhost:4001/health' },
    { name: 'organizations', url: `${env.organizationsServiceUrl}/health` },
    { name: 'access-control', url: 'http://localhost:4003/health' },
    { name: 'subscriptions', url: `${env.subscriptionsServiceUrl}/health` },
    { name: 'file-storage', url: 'http://localhost:4021/health' },
    { name: 'workflow', url: 'http://localhost:4020/health' },
    { name: 'reporting', url: 'http://localhost:4017/health' },
    { name: 'audit', url: `${env.auditServiceUrl}/health` },
    { name: 'platform-admin', url: `http://localhost:${env.port}/health` }
  ];

  const results = await Promise.all(
    targets.map(async (t) => {
      if (t.name === 'platform-admin') {
        return { name: t.name, status: 'HEALTHY', latencyMs: 1, checkedAt: new Date().toISOString() };
      }
      if (customHealthFetcher) {
        return customHealthFetcher(t);
      }
      const start = Date.now();
      try {
        const res = await fetch(t.url, { signal: AbortSignal.timeout(1500) });
        return {
          name: t.name,
          status: res.ok ? 'HEALTHY' : 'DEGRADED',
          latencyMs: Date.now() - start,
          checkedAt: new Date().toISOString()
        };
      } catch {
        return {
          name: t.name,
          status: 'UNKNOWN',
          latencyMs: null,
          checkedAt: new Date().toISOString()
        };
      }
    })
  );

  return results;
}

export async function createSupportCase(payload, adminId) {
  const c = await PlatformSupportCase.create({
    caseNumber: `SUP-${Date.now()}-${randomUUID().slice(0, 4).toUpperCase()}`,
    organizationId: payload.organizationId,
    category: payload.category || 'GENERAL_SUPPORT',
    priority: payload.priority || 'MEDIUM',
    subject: payload.subject,
    description: payload.description,
    createdByAdminId: adminId
  });
  await recordOutboxEvent({
    aggregateType: 'support_case',
    aggregateId: c.id,
    eventType: PLATFORM_EVENTS.SUPPORT_CASE_CREATED,
    data: { caseId: c.id, caseNumber: c.caseNumber, organizationId: c.organizationId, priority: c.priority }
  });
  return c;
}
