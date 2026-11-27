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
  RECONCILIATION_READ: 'reconciliation.read',
  RECONCILIATION_CREATE: 'reconciliation.create',
  RECONCILIATION_APPROVE: 'reconciliation.approve',
  RECONCILIATION_BANK_ACCOUNTS_MANAGE: 'reconciliation.bank_accounts.manage',
  RECONCILIATION_STATEMENTS_UPLOAD: 'reconciliation.statements.upload',
  RECONCILIATION_STATEMENTS_PROCESS: 'reconciliation.statements.process',
  RECONCILIATION_MATCHES_VIEW: 'reconciliation.matches.view',
  RECONCILIATION_MATCHES_CREATE: 'reconciliation.matches.create',
  RECONCILIATION_MATCHES_APPROVE: 'reconciliation.matches.approve',
  RECONCILIATION_MATCHES_REVERSE: 'reconciliation.matches.reverse',
  RECONCILIATION_EXCEPTIONS_MANAGE: 'reconciliation.exceptions.manage',
  RECONCILIATION_SESSIONS_COMPLETE: 'reconciliation.sessions.complete',
  RECONCILIATION_SESSIONS_APPROVE: 'reconciliation.sessions.approve',
  RECONCILIATION_REPORTS_EXPORT: 'reconciliation.reports.export',

  // Collections & Recovery
  COLLECTIONS_READ: 'collections.read',
  COLLECTIONS_ASSIGN: 'collections.assign',
  COLLECTIONS_MANAGE_PROMISES: 'collections.manage_promises',
  COLLECTIONS_CASES_CREATE: 'collections.cases.create',
  COLLECTIONS_CASES_UPDATE: 'collections.cases.update',
  COLLECTIONS_CASES_ASSIGN: 'collections.cases.assign',
  COLLECTIONS_CASES_CLOSE: 'collections.cases.close',
  COLLECTIONS_TASKS_CREATE: 'collections.tasks.create',
  COLLECTIONS_TASKS_UPDATE: 'collections.tasks.update',
  COLLECTIONS_PROMISES_CREATE: 'collections.promises.create',
  COLLECTIONS_PROMISES_MANAGE: 'collections.promises.manage',
  COLLECTIONS_DISPUTES_CREATE: 'collections.disputes.create',
  COLLECTIONS_DISPUTES_MANAGE: 'collections.disputes.manage',
  COLLECTIONS_RULES_MANAGE: 'collections.rules.manage',
  COLLECTIONS_REPORTS_VIEW: 'collections.reports.view',
  COLLECTIONS_REPORTS_EXPORT: 'collections.reports.export',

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
  PRODUCTS_ACTIVITY_READ: 'products.activity.read',
  CREDIT_NOTES_READ: 'credit_notes.read',
  CREDIT_NOTES_CREATE: 'credit_notes.create',
  CREDIT_NOTES_UPDATE: 'credit_notes.update',
  CREDIT_NOTES_SUBMIT: 'credit_notes.submit',
  CREDIT_NOTES_APPROVE: 'credit_notes.approve',
  CREDIT_NOTES_ISSUE: 'credit_notes.issue',
  CREDIT_NOTES_APPLY: 'credit_notes.apply',
  CREDIT_NOTES_VOID: 'credit_notes.void',
  CREDIT_NOTES_EXPORT: 'credit_notes.export',
  CREDIT_NOTES_MANAGE_CONFIG: 'credit_notes.manage_config',
  REPORTS_READ: 'reports.read',
  REPORTS_RUN: 'reports.run',
  REPORTS_MANAGE_DEFINITIONS: 'reports.manage_definitions',
  REPORTS_SCHEDULE: 'reports.schedule',
  REPORTS_MANAGE_SCHEDULES: 'reports.manage_schedules',
  REPORTS_DOWNLOAD: 'reports.download',
  REPORTS_EXPORT: 'reports.export',
  WORKFLOWS_READ: 'workflows.read',
  WORKFLOWS_MANAGE: 'workflows.manage',
  WORKFLOWS_START: 'workflows.start',
  WORKFLOWS_APPROVE: 'workflows.approve',
  WORKFLOWS_REASSIGN: 'workflows.reassign',
  WORKFLOWS_CANCEL: 'workflows.cancel',
  WORKFLOWS_ADMIN_OVERRIDE: 'workflows.admin_override'
});
