/**
 * Notifications Service Constants & Enumerations
 */

export const NOTIFICATION_CATEGORIES = Object.freeze({
  BILLING: 'billing',
  PAYMENTS: 'payments',
  RECONCILIATION: 'reconciliation',
  COLLECTIONS: 'collections',
  COMMUNICATIONS: 'communications',
  INTELLIGENCE: 'intelligence',
  SECURITY: 'security',
  SYSTEM: 'system'
});

export const NOTIFICATION_PRIORITIES = Object.freeze({
  LOW: 'low',
  NORMAL: 'normal',
  HIGH: 'high',
  URGENT: 'urgent'
});

export const NOTIFICATION_STATUSES = Object.freeze({
  UNREAD: 'unread',
  READ: 'read',
  ARCHIVED: 'archived'
});

export const DEFAULT_ENABLED_CATEGORIES = Object.freeze([
  'billing',
  'payments',
  'reconciliation',
  'collections',
  'communications',
  'intelligence',
  'security',
  'system'
]);

export const NOTIFICATION_EVENTS = Object.freeze({
  NOTIFICATION_CREATED: 'notification.created.v1',
  NOTIFICATION_READ: 'notification.read.v1',
  NOTIFICATION_ARCHIVED: 'notification.archived.v1',
  PREFERENCES_UPDATED: 'notification.preferences_updated.v1'
});
