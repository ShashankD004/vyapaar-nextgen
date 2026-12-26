'use strict';

const crypto = require('node:crypto');

const PERMISSIONS = [
  // Dashboard & Platform
  { key: 'dashboard.read', module: 'dashboard', action: 'read', desc: 'View executive KPI metrics, receivables overview, and operational summary', resource: 'dashboard' },
  { key: 'platform.manage', module: 'platform', action: 'manage', desc: 'Platform administration, cross-tenant telemetry, and system maintenance', resource: 'platform' },

  // Customers
  { key: 'customers.read', module: 'customers', action: 'read', desc: 'View customer records, credit terms, and contact information', resource: 'customer' },
  { key: 'customers.create', module: 'customers', action: 'create', desc: 'Register and onboard new customer accounts', resource: 'customer' },
  { key: 'customers.update', module: 'customers', action: 'update', desc: 'Modify customer profile, addresses, and credit limits', resource: 'customer' },
  { key: 'customers.archive', module: 'customers', action: 'archive', desc: 'Archive or deactivate customer accounts', resource: 'customer' },
  { key: 'customers.export', module: 'customers', action: 'export', desc: 'Export customer directories, contact registries, and credit reports', resource: 'customer' },

  // Invoices
  { key: 'invoices.read', module: 'invoices', action: 'read', desc: 'View sales invoices, credit notes, and billing history', resource: 'invoice' },
  { key: 'invoices.create', module: 'invoices', action: 'create', desc: 'Draft new sales invoices and billing documents', resource: 'invoice' },
  { key: 'invoices.update', module: 'invoices', action: 'update', desc: 'Modify draft invoices and line items prior to issuance', resource: 'invoice' },
  { key: 'invoices.issue', module: 'invoices', action: 'issue', desc: 'Finalize, generate IRN, and legally issue GST tax invoices', resource: 'invoice' },
  { key: 'invoices.void', module: 'invoices', action: 'void', desc: 'Cancel or void issued invoices with audit trail', resource: 'invoice' },
  { key: 'invoices.update_draft', module: 'invoices', action: 'update_draft', desc: 'Edit draft invoices prior to official issuance', resource: 'invoice' },
  { key: 'invoices.delete_draft', module: 'invoices', action: 'delete_draft', desc: 'Delete unissued draft invoices without affecting issued sequences', resource: 'invoice' },
  { key: 'invoices.export', module: 'invoices', action: 'export', desc: 'Export invoice PDFs, JSON payloads, and billing schedules', resource: 'invoice' },
  { key: 'invoices.manage_numbering', module: 'invoices', action: 'manage_numbering', desc: 'Configure organization invoice numbering prefixes, formats, and financial year reset policies', resource: 'invoice_config' },

  // Payments
  { key: 'payments.read', module: 'payments', action: 'read', desc: 'View incoming customer payment records, receipts, and allocations', resource: 'payment' },
  { key: 'payments.create', module: 'payments', action: 'create', desc: 'Create and record new customer payment transactions', resource: 'payment' },
  { key: 'payments.record', module: 'payments', action: 'record', desc: 'Record received customer payments across supported channels', resource: 'payment' },
  { key: 'payments.allocate', module: 'payments', action: 'allocate', desc: 'Allocate recorded payments against outstanding invoices', resource: 'payment' },
  { key: 'payments.reverse', module: 'payments', action: 'reverse', desc: 'Reverse recorded payments or issued receipts (Sensitive financial action)', resource: 'payment' },
  { key: 'payments.refund', module: 'payments', action: 'refund', desc: 'Process customer payment refunds (Sensitive financial action)', resource: 'payment' },
  { key: 'payments.export', module: 'payments', action: 'export', desc: 'Export payment records, receipts, and allocation ledgers', resource: 'payment' },
  { key: 'payments.view_customer_history', module: 'payments', action: 'view_customer_history', desc: 'View complete payment and reconciliation history for a customer', resource: 'payment' },

  // Reconciliation
  { key: 'reconciliation.read', module: 'reconciliation', action: 'read', desc: 'View bank statement matching records and ledger balances', resource: 'reconciliation' },
  { key: 'reconciliation.create', module: 'reconciliation', action: 'create', desc: 'Initiate automated and manual bank statement reconciliation', resource: 'reconciliation' },
  { key: 'reconciliation.approve', module: 'reconciliation', action: 'approve', desc: 'Approve reconciled items and trigger general ledger postings', resource: 'reconciliation' },
  { key: 'reconciliation.bank_accounts.manage', module: 'reconciliation', action: 'bank_accounts.manage', desc: 'Create, update, and manage tenant bank account configurations', resource: 'reconciliation' },
  { key: 'reconciliation.statements.upload', module: 'reconciliation', action: 'statements.upload', desc: 'Upload bank statement files (CSV, MT940, etc.) for import', resource: 'reconciliation' },
  { key: 'reconciliation.statements.process', module: 'reconciliation', action: 'statements.process', desc: 'Trigger parsing, validation, and ingestion of bank statements', resource: 'reconciliation' },
  { key: 'reconciliation.matches.view', module: 'reconciliation', action: 'matches.view', desc: 'View suggested and confirmed bank-to-payment match candidates', resource: 'reconciliation' },
  { key: 'reconciliation.matches.create', module: 'reconciliation', action: 'matches.create', desc: 'Execute automatic matching or create manual match links', resource: 'reconciliation' },
  { key: 'reconciliation.matches.approve', module: 'reconciliation', action: 'matches.approve', desc: 'Formally approve candidate matches for financial settlement', resource: 'reconciliation' },
  { key: 'reconciliation.matches.reverse', module: 'reconciliation', action: 'matches.reverse', desc: 'Reverse confirmed or approved reconciliation matches', resource: 'reconciliation' },
  { key: 'reconciliation.exceptions.manage', module: 'reconciliation', action: 'exceptions.manage', desc: 'Investigate, assign, classify, and resolve reconciliation exceptions', resource: 'reconciliation' },
  { key: 'reconciliation.sessions.complete', module: 'reconciliation', action: 'sessions.complete', desc: 'Mark reconciliation sessions as completed for managerial review', resource: 'reconciliation' },
  { key: 'reconciliation.sessions.approve', module: 'reconciliation', action: 'sessions.approve', desc: 'Provide final managerial or owner sign-off and approval on sessions', resource: 'reconciliation' },
  { key: 'reconciliation.reports.export', module: 'reconciliation', action: 'reports.export', desc: 'Export reconciliation summaries, discrepancies, and unmatched reports', resource: 'reconciliation' },

  // Collections
  { key: 'collections.read', module: 'collections', action: 'read', desc: 'View collection queues, aging receivables, and debtor notes', resource: 'collection' },
  { key: 'collections.assign', module: 'collections', action: 'assign', desc: 'Assign customer collection cases to collections agents', resource: 'collection' },
  { key: 'collections.manage_promises', module: 'collections', action: 'manage_promises', desc: 'Record and track payment promises and follow-up schedules', resource: 'collection' },
  { key: 'collections.cases.create', module: 'collections', action: 'cases.create', desc: 'Create and open customer or invoice collection cases', resource: 'collection' },
  { key: 'collections.cases.update', module: 'collections', action: 'cases.update', desc: 'Update collection case details, notes, priority, and next follow-up dates', resource: 'collection' },
  { key: 'collections.cases.assign', module: 'collections', action: 'cases.assign', desc: 'Assign or reassign collection cases to debt recovery agents', resource: 'collection' },
  { key: 'collections.cases.close', module: 'collections', action: 'cases.close', desc: 'Formally close resolved, settled, or administratively closed collection cases', resource: 'collection' },
  { key: 'collections.tasks.create', module: 'collections', action: 'tasks.create', desc: 'Create manual and scheduled recovery tasks and reminders', resource: 'collection' },
  { key: 'collections.tasks.update', module: 'collections', action: 'tasks.update', desc: 'Complete, cancel, reassign, or modify collection recovery tasks', resource: 'collection' },
  { key: 'collections.promises.create', module: 'collections', action: 'promises.create', desc: 'Log formal customer promise-to-pay commitments', resource: 'collection' },
  { key: 'collections.promises.manage', module: 'collections', action: 'promises.manage', desc: 'Cancel, update, and manage promise-to-pay records and tracking', resource: 'collection' },
  { key: 'collections.disputes.create', module: 'collections', action: 'disputes.create', desc: 'Log and open customer invoice dispute cases', resource: 'collection' },
  { key: 'collections.disputes.manage', module: 'collections', action: 'disputes.manage', desc: 'Review, assign, update, and resolve collection disputes', resource: 'collection' },
  { key: 'collections.rules.manage', module: 'collections', action: 'rules.manage', desc: 'Configure and govern automated collection trigger-action workflow rules', resource: 'collection' },
  { key: 'collections.reports.view', module: 'collections', action: 'reports.view', desc: 'View receivables aging analysis, collector performance, and recovery metrics', resource: 'collection' },
  { key: 'collections.reports.export', module: 'collections', action: 'reports.export', desc: 'Export collection portfolios, aging ledgers, and recovery audit reports', resource: 'collection' },

  // Reports
  { key: 'reports.read', module: 'reports', action: 'read', desc: 'Access and view receivables aging, DSO, and cash flow analytics', resource: 'report' },
  { key: 'reports.export', module: 'reports', action: 'export', desc: 'Export financial reports and raw accounting ledgers', resource: 'report' },

  // Members
  { key: 'members.read', module: 'members', action: 'read', desc: 'View organization member list and contact details', resource: 'member' },
  { key: 'members.invite', module: 'members', action: 'invite', desc: 'Send invitation tokens to onboard new team members', resource: 'member' },
  { key: 'members.remove', module: 'members', action: 'remove', desc: 'Suspend or remove members from the organization', resource: 'member' },

  // Roles
  { key: 'roles.read', module: 'roles', action: 'read', desc: 'Inspect system role templates and custom organization roles', resource: 'role' },
  { key: 'roles.create', module: 'roles', action: 'create', desc: 'Create custom organization roles and configure permissions', resource: 'role' },
  { key: 'roles.update', module: 'roles', action: 'update', desc: 'Update display name, description, and permission mappings of custom roles', resource: 'role' },
  { key: 'roles.delete', module: 'roles', action: 'delete', desc: 'Archive custom organization roles', resource: 'role' },
  { key: 'roles.assign', module: 'roles', action: 'assign', desc: 'Assign or revoke roles for organization members', resource: 'role' },
  { key: 'roles.manage', module: 'roles', action: 'manage', desc: 'Full administrative governance over roles and authorization policies', resource: 'role' },

  // Organization Settings
  { key: 'organization.settings.read', module: 'organization', action: 'settings.read', desc: 'View organization configuration, currency, and timezone settings', resource: 'settings' },
  { key: 'organization.settings.update', module: 'organization', action: 'settings.update', desc: 'Update organization operational preferences and compliance profile', resource: 'settings' },

  // Products & Service Catalogue
  { key: 'products.read', module: 'products', action: 'read', desc: 'View products, services, and SKU catalogue listings', resource: 'product' },
  { key: 'products.create', module: 'products', action: 'create', desc: 'Create new product and service catalogue entries', resource: 'product' },
  { key: 'products.update', module: 'products', action: 'update', desc: 'Modify product descriptions, classifications, and details', resource: 'product' },
  { key: 'products.archive', module: 'products', action: 'archive', desc: 'Soft-archive products from active catalogue use', resource: 'product' },
  { key: 'products.restore', module: 'products', action: 'restore', desc: 'Restore previously archived catalogue products', resource: 'product' },
  { key: 'products.export', module: 'products', action: 'export', desc: 'Export product catalogue entries, price lists, and inventory classifications', resource: 'product' },
  { key: 'products.price.read', module: 'products', action: 'price.read', desc: 'View selling price and historical selling price trends', resource: 'product' },
  { key: 'products.price.update', module: 'products', action: 'price.update', desc: 'Update product catalogue selling prices', resource: 'product' },
  { key: 'products.cost.read', module: 'products', action: 'cost.read', desc: 'View confidential purchase/reference product costs', resource: 'product' },
  { key: 'products.cost.update', module: 'products', action: 'cost.update', desc: 'Update confidential purchase/reference product costs', resource: 'product' },
  { key: 'products.categories.read', module: 'products', action: 'categories.read', desc: 'View product category hierarchy', resource: 'category' },
  { key: 'products.categories.manage', module: 'products', action: 'categories.manage', desc: 'Create, update, and archive product categories', resource: 'category' },
  { key: 'products.units.read', module: 'products', action: 'units.read', desc: 'View units of measurement', resource: 'unit' },
  { key: 'products.units.manage', module: 'products', action: 'units.manage', desc: 'Create, update, and manage custom units of measurement', resource: 'unit' },
  { key: 'products.tax.read', module: 'products', action: 'tax.read', desc: 'View tax classifications and rates', resource: 'tax_category' },
  { key: 'products.tax.manage', module: 'products', action: 'tax.manage', desc: 'Create, update, and manage tax classifications', resource: 'tax_category' },
  { key: 'products.duplicates.check', module: 'products', action: 'duplicates.check', desc: 'Check for potential duplicate catalogue entries', resource: 'product' },
  { key: 'products.activity.read', module: 'products', action: 'activity.read', desc: 'View product catalogue activity and audit history', resource: 'product' },

  // Communications (Module 11)
  { key: 'communications.read', module: 'communications', action: 'read', desc: 'View communications, delivery status, and message history', resource: 'communication' },
  { key: 'communications.send', module: 'communications', action: 'send', desc: 'Request, schedule, and send customer and internal communications', resource: 'communication' },
  { key: 'communications.manage', module: 'communications', action: 'manage', desc: 'Cancel, retry, and administer queued communications', resource: 'communication' },
  { key: 'communications.templates.read', module: 'communications', action: 'templates.read', desc: 'View message templates across channels and languages', resource: 'template' },
  { key: 'communications.templates.manage', module: 'communications', action: 'templates.manage', desc: 'Create, update, activate, and archive message templates', resource: 'template' },
  { key: 'communications.preferences.read', module: 'communications', action: 'preferences.read', desc: 'View customer communication preferences and consent status', resource: 'preference' },
  { key: 'communications.preferences.manage', module: 'communications', action: 'preferences.manage', desc: 'Record consent, update preferences, and process opt-outs', resource: 'preference' },

  // Intelligence & Copilot (Module 12)
  { key: 'intelligence.read', module: 'intelligence', action: 'read', desc: 'View intelligence dashboard, risk scores, forecasts, and analytics', resource: 'intelligence' },
  { key: 'intelligence.copilot', module: 'intelligence', action: 'copilot', desc: 'Interact with the Cash Recovery Copilot conversational agent', resource: 'intelligence' },
  { key: 'intelligence.recommendations.manage', module: 'intelligence', action: 'recommendations.manage', desc: 'Accept, dismiss, defer, and manage intelligence recommendations', resource: 'recommendation' },
  { key: 'intelligence.forecasts.manage', module: 'intelligence', action: 'forecasts.manage', desc: 'Generate cash recovery forecasts and run what-if simulations', resource: 'forecast' },

  // Audit & Compliance (Module 13)
  { key: 'audit.read', module: 'audit', action: 'read', desc: 'View audit logs, event details, and compliance summaries', resource: 'audit' },
  { key: 'audit.export', module: 'audit', action: 'export', desc: 'Export audit events and compliance records to CSV or JSON', resource: 'audit' },
  { key: 'audit.verify', module: 'audit', action: 'verify', desc: 'Perform cryptographic integrity verification on hash chains', resource: 'audit' },

  // In-App Notifications (Module 14)
  { key: 'notifications.read', module: 'notifications', action: 'read', desc: 'View in-app notifications and user alert feeds', resource: 'notification' },
  { key: 'notifications.manage', module: 'notifications', action: 'manage', desc: 'Mark read, archive, and manage notification states', resource: 'notification' },
  { key: 'notifications.preferences.read', module: 'notifications', action: 'preferences.read', desc: 'View user alert delivery preferences and categories', resource: 'notification_preference' },
  { key: 'notifications.preferences.manage', module: 'notifications', action: 'preferences.manage', desc: 'Configure notification channels, quiet hours, and alerts', resource: 'notification_preference' },

  // Analytics, Forecasting, Imports & Exports
  { key: 'analytics.read', module: 'analytics', action: 'read', desc: 'View organization analytics KPIs and trends', resource: 'analytics' },
  { key: 'forecasting.read', module: 'forecasting', action: 'read', desc: 'View cash-flow and receivables forecasts', resource: 'forecast' },
  { key: 'forecasting.create', module: 'forecasting', action: 'create', desc: 'Run cash-flow forecast simulations', resource: 'forecast' },
  { key: 'imports.read', module: 'imports', action: 'read', desc: 'View bulk import jobs and validation results', resource: 'import' },
  { key: 'imports.create', module: 'imports', action: 'create', desc: 'Upload and commit bulk data imports', resource: 'import' },
  { key: 'exports.read', module: 'exports', action: 'read', desc: 'View and download organization exports', resource: 'export' },
  { key: 'exports.create', module: 'exports', action: 'create', desc: 'Create CSV, Excel, and PDF export jobs', resource: 'export' }
];

const SYSTEM_ROLES = [
  {
    key: 'super_admin',
    name: 'Super Admin',
    desc: 'Platform infrastructure and tenant governance administrator (strictly bounded from tenant financial ledgers)',
    is_protected: true,
    is_default: false,
    permissions: [
      'platform.manage',
      'organization.settings.read',
      'members.read',
      'roles.read',
      'audit.read',
      'audit.verify',
      'notifications.read'
    ]
  },
  {
    key: 'business_owner',
    name: 'Business Owner',
    desc: 'Complete operational and governance authority within the organization tenant',
    is_protected: true,
    is_default: false,
    permissions: PERMISSIONS.filter((p) => p.key !== 'platform.manage').map((p) => p.key)
  },
  {
    key: 'admin',
    name: 'Admin',
    desc: 'Tenant administration, team onboarding, and operational management',
    is_protected: true,
    is_default: false,
    permissions: [
      'customers.read', 'customers.create', 'customers.update',
      'invoices.read', 'invoices.create', 'invoices.update', 'invoices.update_draft', 'invoices.issue', 'invoices.delete_draft', 'invoices.export', 'invoices.manage_numbering',
      'payments.read', 'payments.record', 'payments.allocate',
      'reconciliation.read',
      'collections.read', 'collections.assign', 'collections.manage_promises',
      'collections.cases.create', 'collections.cases.update', 'collections.cases.assign', 'collections.cases.close',
      'collections.tasks.create', 'collections.tasks.update',
      'collections.promises.create', 'collections.promises.manage',
      'collections.disputes.create', 'collections.disputes.manage',
      'collections.rules.manage', 'collections.reports.view', 'collections.reports.export',
      'reports.read', 'reports.export',
      'members.read', 'members.invite', 'members.remove',
      'roles.read', 'roles.create', 'roles.update', 'roles.assign',
      'organization.settings.read', 'organization.settings.update',
      'products.read', 'products.create', 'products.update', 'products.archive', 'products.restore',
      'products.price.read', 'products.price.update', 'products.cost.read', 'products.cost.update',
      'products.categories.read', 'products.categories.manage',
      'products.units.read', 'products.units.manage',
      'products.tax.read', 'products.tax.manage',
      'products.duplicates.check', 'products.activity.read'
    ]
  },
  {
    key: 'finance_manager',
    name: 'Finance Manager',
    desc: 'Supervises billing, payment recording, ledger matching, and debt recovery',
    is_protected: true,
    is_default: false,
    permissions: [
      'customers.read',
      'invoices.read', 'invoices.create', 'invoices.update', 'invoices.update_draft', 'invoices.issue', 'invoices.void', 'invoices.delete_draft', 'invoices.export', 'invoices.manage_numbering',
      'payments.read', 'payments.record', 'payments.allocate',
      'reconciliation.read', 'reconciliation.create', 'reconciliation.approve',
      'collections.read', 'collections.assign', 'collections.manage_promises',
      'collections.cases.create', 'collections.cases.update', 'collections.cases.assign', 'collections.cases.close',
      'collections.tasks.create', 'collections.tasks.update',
      'collections.promises.create', 'collections.promises.manage',
      'collections.disputes.create', 'collections.disputes.manage',
      'collections.rules.manage', 'collections.reports.view', 'collections.reports.export',
      'reports.read', 'reports.export',
      'products.read', 'products.price.read', 'products.price.update',
      'products.cost.read', 'products.cost.update',
      'products.categories.read', 'products.categories.manage',
      'products.units.read', 'products.tax.read', 'products.tax.manage', 'products.activity.read'
    ]
  },
  {
    key: 'accountant',
    name: 'Accountant',
    desc: 'Day-to-day invoice creation, receipt logging, and statement reconciliation',
    is_protected: true,
    is_default: false,
    permissions: [
      'customers.read',
      'invoices.read', 'invoices.create', 'invoices.update_draft', 'invoices.export',
      'payments.read', 'payments.record',
      'reconciliation.read', 'reconciliation.create',
      'reports.read',
      'products.read', 'products.price.read', 'products.cost.read',
      'products.categories.read', 'products.units.read', 'products.tax.read'
    ]
  },
  {
    key: 'collections_agent',
    name: 'Collections Agent',
    desc: 'Executes customer recovery follow-ups, logging promises, and tracking aging debt',
    is_protected: true,
    is_default: false,
    permissions: [
      'customers.read',
      'invoices.read',
      'collections.read', 'collections.assign', 'collections.manage_promises',
      'collections.cases.create', 'collections.cases.update', 'collections.cases.assign',
      'collections.tasks.create', 'collections.tasks.update',
      'collections.promises.create', 'collections.promises.manage',
      'collections.disputes.create', 'collections.reports.view',
      'products.read', 'products.price.read', 'products.categories.read',
      'products.units.read', 'products.tax.read'
    ]
  },
  {
    key: 'shop_owner',
    name: 'Shop Owner',
    desc: 'Branch/shop-scoped owner managing customers, products, invoices, and payments for their authorized shop',
    is_protected: true,
    is_default: false,
    permissions: [
      'dashboard.read',
      'customers.read', 'customers.create', 'customers.update',
      'products.read', 'products.create', 'products.update', 'products.price.read', 'products.categories.read', 'products.units.read', 'products.tax.read',
      'invoices.read', 'invoices.create', 'invoices.update', 'invoices.update_draft', 'invoices.issue',
      'payments.read', 'payments.create', 'payments.record', 'payments.allocate',
      'analytics.read', 'reports.read',
      'notifications.read', 'notifications.manage'
    ]
  },
  {
    key: 'sales_manager',
    name: 'Sales Manager',
    desc: 'Manages customers, products, sales invoicing, and analytics',
    is_protected: true,
    is_default: false,
    permissions: [
      'dashboard.read',
      'customers.read', 'customers.create', 'customers.update', 'customers.export',
      'products.read', 'products.create', 'products.update', 'products.price.read', 'products.categories.read', 'products.units.read', 'products.tax.read',
      'invoices.read', 'invoices.create', 'invoices.update', 'invoices.update_draft', 'invoices.issue', 'invoices.export',
      'analytics.read', 'reports.read',
      'notifications.read', 'notifications.manage'
    ]
  },
  {
    key: 'employee',
    name: 'Employee',
    desc: 'Standard operational employee with assigned read and basic operational permissions',
    is_protected: true,
    is_default: false,
    permissions: [
      'dashboard.read',
      'customers.read',
      'products.read', 'products.price.read',
      'invoices.read',
      'notifications.read', 'notifications.manage'
    ]
  },
  {
    key: 'viewer',
    name: 'Viewer',
    desc: 'Read-only visibility across authorized business records without write privileges',
    is_protected: true,
    is_default: true,
    permissions: [
      'customers.read',
      'invoices.read',
      'payments.read',
      'reconciliation.read',
      'collections.read',
      'reports.read',
      'members.read',
      'organization.settings.read',
      'products.read', 'products.price.read', 'products.categories.read',
      'products.units.read', 'products.tax.read'
    ]
  }
];

module.exports = {
  async up(queryInterface, _Sequelize) {
    const permissionMap = new Map();

    // 1. Upsert Permissions
    for (const p of PERMISSIONS) {
      const existing = await queryInterface.rawSelect(
        'permissions',
        { where: { permission_key: p.key } },
        ['id']
      );

      let permId = existing;
      if (!existing) {
        permId = crypto.randomUUID();
        await queryInterface.bulkInsert('permissions', [
          {
            id: permId,
            permission_key: p.key,
            module: p.module,
            action: p.action,
            description: p.desc,
            resource_type: p.resource,
            is_system: true,
            created_at: new Date(),
            updated_at: new Date()
          }
        ]);
      }
      permissionMap.set(p.key, permId);
    }

    // 2. Upsert System Roles & Permissions
    for (const r of SYSTEM_ROLES) {
      const existingRole = await queryInterface.rawSelect(
        'roles',
        { where: { organization_id: null, role_key: r.key } },
        ['id']
      );

      let roleId = existingRole;
      if (!existingRole) {
        roleId = crypto.randomUUID();
        await queryInterface.bulkInsert('roles', [
          {
            id: roleId,
            organization_id: null,
            role_key: r.key,
            display_name: r.name,
            description: r.desc,
            is_system: true,
            is_default: r.is_default,
            is_protected: r.is_protected,
            status: 'active',
            created_by: null,
            created_at: new Date(),
            updated_at: new Date()
          }
        ]);
      }

      // Map role permissions
      for (const permKey of r.permissions) {
        const permId = permissionMap.get(permKey);
        if (permId) {
          const mappingExists = await queryInterface.rawSelect(
            'role_permissions',
            { where: { role_id: roleId, permission_id: permId } },
            ['id']
          );

          if (!mappingExists) {
            await queryInterface.bulkInsert('role_permissions', [
              {
                id: crypto.randomUUID(),
                role_id: roleId,
                permission_id: permId,
                created_at: new Date()
              }
            ]);
          }
        }
      }
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('role_permissions', null, {});
    await queryInterface.bulkDelete('roles', { is_system: true }, {});
    await queryInterface.bulkDelete('permissions', { is_system: true }, {});
  }
};
