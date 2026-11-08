import { createEventEnvelope } from '@vyapaar/shared';

export const ORG_EVENT_TYPES = Object.freeze({
  ORGANIZATION_CREATED: 'vyapaar.organization.created',
  ORGANIZATION_UPDATED: 'vyapaar.organization.updated',
  ORGANIZATION_SUSPENDED: 'vyapaar.organization.suspended',
  ORGANIZATION_REACTIVATED: 'vyapaar.organization.reactivated',
  MEMBERSHIP_CREATED: 'vyapaar.membership.created',
  MEMBERSHIP_ROLE_CHANGED: 'vyapaar.membership.role_changed',
  MEMBERSHIP_REMOVED: 'vyapaar.membership.removed',
  INVITATION_CREATED: 'vyapaar.invitation.created',
  INVITATION_ACCEPTED: 'vyapaar.invitation.accepted',
  INVITATION_REVOKED: 'vyapaar.invitation.revoked'
});

export const ROUTING_KEYS = Object.freeze({
  [ORG_EVENT_TYPES.ORGANIZATION_CREATED]: 'organization.created.v1',
  [ORG_EVENT_TYPES.ORGANIZATION_UPDATED]: 'organization.updated.v1',
  [ORG_EVENT_TYPES.ORGANIZATION_SUSPENDED]: 'organization.suspended.v1',
  [ORG_EVENT_TYPES.ORGANIZATION_REACTIVATED]: 'organization.reactivated.v1',
  [ORG_EVENT_TYPES.MEMBERSHIP_CREATED]: 'membership.created.v1',
  [ORG_EVENT_TYPES.MEMBERSHIP_ROLE_CHANGED]: 'membership.role_changed.v1',
  [ORG_EVENT_TYPES.MEMBERSHIP_REMOVED]: 'membership.removed.v1',
  [ORG_EVENT_TYPES.INVITATION_CREATED]: 'invitation.created.v1',
  [ORG_EVENT_TYPES.INVITATION_ACCEPTED]: 'invitation.accepted.v1',
  [ORG_EVENT_TYPES.INVITATION_REVOKED]: 'invitation.revoked.v1'
});

export function buildEventEnvelope(type, aggregateType, aggregateId, data, correlationId) {
  return createEventEnvelope({
    type,
    source: '/services/organizations-service',
    correlationId,
    metadata: {
      aggregateType,
      aggregateId
    },
    data
  });
}

