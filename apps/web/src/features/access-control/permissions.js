/**
 * Client-Side Permission Definitions
 * 100% synchronized with Access Control Service permission catalogue.
 */

export const PERMISSIONS = Object.freeze({
  // Customers & Contacts
  CUSTOMERS_CREATE: 'customers.create',
  CUSTOMERS_READ: 'customers.read',
  CUSTOMERS_UPDATE: 'customers.update',
  CUSTOMERS_ARCHIVE: 'customers.archive',
  CUSTOMERS_DELETE: 'customers.delete',

  // Invoices & Billing
  INVOICES_CREATE: 'invoices.create',
  INVOICES_READ: 'invoices.read',
  INVOICES_UPDATE: 'invoices.update',
  INVOICES_DELETE: 'invoices.delete',
  INVOICES_APPROVE: 'invoices.approve',

  // Payments & Transactions
  PAYMENTS_CREATE: 'payments.create',
  PAYMENTS_READ: 'payments.read',
  PAYMENTS_UPDATE: 'payments.update',
  PAYMENTS_DELETE: 'payments.delete',
  PAYMENTS_REFUND: 'payments.refund',

  // Reconciliation
  RECONCILIATION_EXECUTE: 'reconciliation.execute',
  RECONCILIATION_READ: 'reconciliation.read',
  RECONCILIATION_RESOLVE: 'reconciliation.resolve',

  // Collections & Recovery
  COLLECTIONS_MANAGE: 'collections.manage',
  COLLECTIONS_COMMUNICATE: 'collections.communicate',

  // Financial Reports
  REPORTS_READ: 'reports.read',
  REPORTS_EXPORT: 'reports.export',

  // Team & Organization Management
  MEMBERS_INVITE: 'members.invite',
  MEMBERS_READ: 'members.read',
  MEMBERS_UPDATE: 'members.update',
  MEMBERS_REMOVE: 'members.remove',

  // Roles & Access Control
  ROLES_CREATE: 'roles.create',
  ROLES_READ: 'roles.read',
  ROLES_UPDATE: 'roles.update',
  ROLES_DELETE: 'roles.delete',
  ROLES_ASSIGN: 'roles.assign',

  // Organization Settings
  ORG_SETTINGS_UPDATE: 'org.settings.update'
});
