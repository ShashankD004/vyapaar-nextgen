/**
 * Predefined System Role Templates & Permission Matrix
 * Adheres strictly to Module 4 Part F requirements.
 */

export const SYSTEM_ROLE_KEYS = Object.freeze({
  BUSINESS_OWNER: 'business_owner',
  ADMIN: 'admin',
  FINANCE_MANAGER: 'finance_manager',
  ACCOUNTANT: 'accountant',
  COLLECTIONS_AGENT: 'collections_agent',
  VIEWER: 'viewer'
});

export const SYSTEM_ROLES = Object.freeze([
  {
    role_key: SYSTEM_ROLE_KEYS.BUSINESS_OWNER,
    display_name: 'Business Owner',
    description: 'Complete operational and governance authority within the organization tenant',
    is_system: true,
    is_default: false,
    is_protected: true,
    permissions: [
      'customers.read',
      'customers.create',
      'customers.update',
      'customers.archive',
      'invoices.read',
      'invoices.create',
      'invoices.update',
      'invoices.issue',
      'invoices.void',
      'payments.read',
      'payments.record',
      'payments.allocate',
      'payments.reverse',
      'reconciliation.read',
      'reconciliation.create',
      'reconciliation.approve',
      'collections.read',
      'collections.assign',
      'collections.manage_promises',
      'reports.read',
      'reports.export',
      'members.read',
      'members.invite',
      'members.remove',
      'roles.read',
      'roles.create',
      'roles.update',
      'roles.delete',
      'roles.assign',
      'roles.manage',
      'organization.settings.read',
      'organization.settings.update'
    ]
  },
  {
    role_key: SYSTEM_ROLE_KEYS.ADMIN,
    display_name: 'Admin',
    description: 'Tenant administration, team onboarding, and operational management',
    is_system: true,
    is_default: false,
    is_protected: true,
    permissions: [
      'customers.read',
      'customers.create',
      'customers.update',
      'invoices.read',
      'invoices.create',
      'invoices.update',
      'invoices.issue',
      'payments.read',
      'payments.record',
      'payments.allocate',
      'reconciliation.read',
      'collections.read',
      'collections.assign',
      'collections.manage_promises',
      'reports.read',
      'reports.export',
      'members.read',
      'members.invite',
      'members.remove',
      'roles.read',
      'roles.create',
      'roles.update',
      'roles.assign',
      'organization.settings.read',
      'organization.settings.update'
    ]
  },
  {
    role_key: SYSTEM_ROLE_KEYS.FINANCE_MANAGER,
    display_name: 'Finance Manager',
    description: 'Supervises billing, payment recording, ledger matching, and debt recovery',
    is_system: true,
    is_default: false,
    is_protected: true,
    permissions: [
      'customers.read',
      'invoices.read',
      'invoices.create',
      'invoices.update',
      'invoices.issue',
      'payments.read',
      'payments.record',
      'payments.allocate',
      'reconciliation.read',
      'reconciliation.create',
      'reconciliation.approve',
      'collections.read',
      'collections.manage_promises',
      'reports.read',
      'reports.export'
    ]
  },
  {
    role_key: SYSTEM_ROLE_KEYS.ACCOUNTANT,
    display_name: 'Accountant',
    description: 'Day-to-day invoice creation, receipt logging, and statement reconciliation',
    is_system: true,
    is_default: false,
    is_protected: true,
    permissions: [
      'customers.read',
      'invoices.read',
      'invoices.create',
      'payments.read',
      'payments.record',
      'reconciliation.read',
      'reconciliation.create',
      'reports.read'
    ]
  },
  {
    role_key: SYSTEM_ROLE_KEYS.COLLECTIONS_AGENT,
    display_name: 'Collections Agent',
    description: 'Executes customer recovery follow-ups, logging promises, and tracking aging debt',
    is_system: true,
    is_default: false,
    is_protected: true,
    permissions: [
      'customers.read',
      'invoices.read',
      'collections.read',
      'collections.assign',
      'collections.manage_promises'
    ]
  },
  {
    role_key: SYSTEM_ROLE_KEYS.VIEWER,
    display_name: 'Viewer',
    description: 'Read-only visibility across authorized business records without write privileges',
    is_system: true,
    is_default: true,
    is_protected: true,
    permissions: [
      'customers.read',
      'invoices.read',
      'payments.read',
      'reconciliation.read',
      'collections.read',
      'reports.read',
      'members.read',
      'organization.settings.read'
    ]
  }
]);
