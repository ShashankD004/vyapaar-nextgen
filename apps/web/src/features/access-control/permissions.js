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
  INVOICES_UPDATE_DRAFT: 'invoices.update_draft',
  INVOICES_ISSUE: 'invoices.issue',
  INVOICES_VOID: 'invoices.void',
  INVOICES_DELETE_DRAFT: 'invoices.delete_draft',
  INVOICES_EXPORT: 'invoices.export',
  INVOICES_MANAGE_NUMBERING: 'invoices.manage_numbering',
  INVOICES_DELETE: 'invoices.delete',
  INVOICES_APPROVE: 'invoices.approve',

  // Payments & Transactions
  PAYMENTS_CREATE: 'payments.create',
  PAYMENTS_RECORD: 'payments.record',
  PAYMENTS_ALLOCATE: 'payments.allocate',
  PAYMENTS_READ: 'payments.read',
  PAYMENTS_UPDATE: 'payments.update',
  PAYMENTS_DELETE: 'payments.delete',
  PAYMENTS_REVERSE: 'payments.reverse',
  PAYMENTS_REFUND: 'payments.refund',
  PAYMENTS_EXPORT: 'payments.export',
  PAYMENTS_VIEW_CUSTOMER_HISTORY: 'payments.view_customer_history',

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
  ORG_SETTINGS_UPDATE: 'org.settings.update',

  // Products & Service Catalogue
  PRODUCTS_READ: 'products.read',
  PRODUCTS_CREATE: 'products.create',
  PRODUCTS_UPDATE: 'products.update',
  PRODUCTS_ARCHIVE: 'products.archive',
  PRODUCTS_RESTORE: 'products.restore',
  PRODUCTS_PRICE_READ: 'products.price.read',
  PRODUCTS_PRICE_UPDATE: 'products.price.update',
  PRODUCTS_COST_READ: 'products.cost.read',
  PRODUCTS_COST_UPDATE: 'products.cost.update',
  PRODUCTS_CATEGORIES_READ: 'products.categories.read',
  PRODUCTS_CATEGORIES_MANAGE: 'products.categories.manage',
  PRODUCTS_UNITS_READ: 'products.units.read',
  PRODUCTS_UNITS_MANAGE: 'products.units.manage',
  PRODUCTS_TAX_READ: 'products.tax.read',
  PRODUCTS_TAX_MANAGE: 'products.tax.manage',
  PRODUCTS_DUPLICATES_CHECK: 'products.duplicates.check',
  PRODUCTS_ACTIVITY_READ: 'products.activity.read'
});
