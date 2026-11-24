import { createEventEnvelope } from '@vyapaar/shared';

export const ACCESS_CONTROL_EVENT_TYPES = Object.freeze({
  ROLE_CREATED: 'vyapaar.role.created',
  ROLE_UPDATED: 'vyapaar.role.updated',
  ROLE_ARCHIVED: 'vyapaar.role.archived',
  ROLE_PERMISSIONS_UPDATED: 'vyapaar.role.permissions_updated',
  USER_ROLE_ASSIGNED: 'vyapaar.user.role_assigned',
  USER_ROLE_REVOKED: 'vyapaar.user.role_revoked',
  USER_ROLES_SYNCHRONIZED: 'vyapaar.user.roles_synchronized',
  AUTHORIZATION_POLICY_UPDATED: 'vyapaar.authorization.policy_updated',
  ACCESS_DENIED: 'vyapaar.authorization.access_denied'
});

export const ROUTING_KEYS = Object.freeze({
  [ACCESS_CONTROL_EVENT_TYPES.ROLE_CREATED]: 'role.created.v1',
  [ACCESS_CONTROL_EVENT_TYPES.ROLE_UPDATED]: 'role.updated.v1',
  [ACCESS_CONTROL_EVENT_TYPES.ROLE_ARCHIVED]: 'role.archived.v1',
  [ACCESS_CONTROL_EVENT_TYPES.ROLE_PERMISSIONS_UPDATED]: 'role.permissions_updated.v1',
  [ACCESS_CONTROL_EVENT_TYPES.USER_ROLE_ASSIGNED]: 'user.role_assigned.v1',
  [ACCESS_CONTROL_EVENT_TYPES.USER_ROLE_REVOKED]: 'user.role_revoked.v1',
  [ACCESS_CONTROL_EVENT_TYPES.USER_ROLES_SYNCHRONIZED]: 'user.roles_synchronized.v1',
  [ACCESS_CONTROL_EVENT_TYPES.AUTHORIZATION_POLICY_UPDATED]: 'authorization.policy_updated.v1',
  [ACCESS_CONTROL_EVENT_TYPES.ACCESS_DENIED]: 'authorization.access_denied.v1'
});

export function buildEventEnvelope(type, aggregateType, aggregateId, data, correlationId) {
  return createEventEnvelope({
    type,
    source: '/services/access-control-service',
    correlationId,
    metadata: {
      aggregateType,
      aggregateId
    },
    data
  });
}
