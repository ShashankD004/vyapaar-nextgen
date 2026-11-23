/**
 * Audit Service Constants & Enumerations
 */

export const AUDIT_CATEGORIES = Object.freeze({
  AUTH: 'auth',
  SECURITY: 'security',
  BILLING: 'billing',
  PAYMENTS: 'payments',
  RECONCILIATION: 'reconciliation',
  COLLECTIONS: 'collections',
  COMMUNICATIONS: 'communications',
  INTELLIGENCE: 'intelligence',
  ACCESS_CONTROL: 'access_control',
  SYSTEM: 'system',
  GENERAL: 'general'
});

export const AUDIT_OUTCOMES = Object.freeze({
  SUCCESS: 'SUCCESS',
  FAILURE: 'FAILURE',
  DENIED: 'DENIED',
  ERROR: 'ERROR'
});

export const ACTOR_TYPES = Object.freeze({
  USER: 'user',
  SYSTEM: 'system',
  API_KEY: 'api_key',
  SERVICE: 'service',
  EXTERNAL_ACTOR: 'external_actor'
});

export const CHECKPOINT_STATUSES = Object.freeze({
  VALID: 'VALID',
  TAMPERED: 'TAMPERED',
  BROKEN_CHAIN: 'BROKEN_CHAIN'
});

export const GENESIS_HASH = '0000000000000000000000000000000000000000000000000000000000000000';

export const AUDIT_EVENTS = Object.freeze({
  EVENT_RECORDED: 'audit.event_recorded.v1',
  INTEGRITY_VERIFIED: 'audit.integrity_verified.v1',
  CHECKPOINT_CREATED: 'audit.checkpoint_created.v1',
  EXPORT_GENERATED: 'audit.export_generated.v1'
});
