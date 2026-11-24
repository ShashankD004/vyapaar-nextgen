import { accessControlPublisher, ACCESS_CONTROL_EVENT_TYPES } from '../events/access-control.publisher.js';

export class AuditService {
  constructor() {
    this.inMemoryLogs = [];
  }

  async recordSecurityEvent({
    eventType,
    organizationId,
    actorUserId,
    targetUserId = null,
    targetRoleId = null,
    details = {},
    status = 'success',
    correlationId
  }) {
    const entry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      eventType,
      organizationId,
      actorUserId,
      targetUserId,
      targetRoleId,
      details,
      status,
      timestamp: new Date().toISOString(),
      correlationId
    };

    this.inMemoryLogs.push(entry);

    // Keep last 1000 in memory
    if (this.inMemoryLogs.length > 1000) {
      this.inMemoryLogs.shift();
    }

    // Publish policy audit event
    await accessControlPublisher.publish({
      type: ACCESS_CONTROL_EVENT_TYPES.AUTHORIZATION_POLICY_UPDATED,
      aggregateType: 'authorization_audit',
      aggregateId: organizationId,
      data: entry,
      correlationId
    });

    return entry;
  }

  async recordAccessDenied({
    organizationId,
    actorUserId,
    requiredPermission,
    attemptedResource = null,
    correlationId
  }) {
    const entry = {
      id: `denied-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      eventType: 'ACCESS_DENIED',
      organizationId,
      actorUserId,
      details: { requiredPermission, attemptedResource },
      status: 'denied',
      timestamp: new Date().toISOString(),
      correlationId
    };

    this.inMemoryLogs.push(entry);
    if (this.inMemoryLogs.length > 1000) {
      this.inMemoryLogs.shift();
    }

    await accessControlPublisher.publish({
      type: ACCESS_CONTROL_EVENT_TYPES.ACCESS_DENIED,
      aggregateType: 'authorization_denial',
      aggregateId: organizationId,
      data: entry,
      correlationId
    });

    return entry;
  }

  getAuditLogs({ organizationId, limit = 50 } = {}) {
    return this.inMemoryLogs
      .filter((l) => !organizationId || l.organizationId === organizationId)
      .slice(-limit);
  }

  clear() {
    this.inMemoryLogs = [];
  }
}

export const auditService = new AuditService();
