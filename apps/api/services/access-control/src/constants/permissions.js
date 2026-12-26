/**
 * Vyapaar NextGEN — Master Permission Catalogue
 * Controlled, immutable system permissions across business and governance domains.
 */

export const PERMISSION_CATALOGUE = Object.freeze([
  // --- Customers Domain ---
  {
    permission_key: 'dashboard.read',
    module: 'dashboard',
    action: 'read',
    description: 'View executive KPI metrics, receivables overview, and operational summary',
    resource_type: 'dashboard'
  },
  {
    permission_key: 'customers.read',
    module: 'customers',
    action: 'read',
    description: 'View customer records, credit terms, and contact information',
    resource_type: 'customer'
  },
  {
    permission_key: 'customers.create',
    module: 'customers',
    action: 'create',
    description: 'Register and onboard new customer accounts',
    resource_type: 'customer'
  },
  {
    permission_key: 'customers.update',
    module: 'customers',
    action: 'update',
    description: 'Modify customer profile, addresses, and credit limits',
    resource_type: 'customer'
  },
  {
    permission_key: 'customers.archive',
    module: 'customers',
    action: 'archive',
    description: 'Archive or deactivate customer accounts',
    resource_type: 'customer'
  },
  {
    permission_key: 'customers.export',
    module: 'customers',
    action: 'export',
    description: 'Export customer directories, contact registries, and credit reports',
    resource_type: 'customer'
  },

  // --- Invoices Domain ---
  {
    permission_key: 'invoices.read',
    module: 'invoices',
    action: 'read',
    description: 'View sales invoices, credit notes, and billing history',
    resource_type: 'invoice'
  },
  {
    permission_key: 'invoices.create',
    module: 'invoices',
    action: 'create',
    description: 'Draft new sales invoices and billing documents',
    resource_type: 'invoice'
  },
  {
    permission_key: 'invoices.update',
    module: 'invoices',
    action: 'update',
    description: 'Modify draft invoices and line items prior to issuance',
    resource_type: 'invoice'
  },
  {
    permission_key: 'invoices.issue',
    module: 'invoices',
    action: 'issue',
    description: 'Finalize, generate IRN, and legally issue GST tax invoices',
    resource_type: 'invoice'
  },
  {
    permission_key: 'invoices.void',
    module: 'invoices',
    action: 'void',
    description: 'Cancel or void issued invoices with audit trail',
    resource_type: 'invoice'
  },
  {
    permission_key: 'invoices.update_draft',
    module: 'invoices',
    action: 'update_draft',
    description: 'Edit draft invoices prior to official issuance',
    resource_type: 'invoice'
  },
  {
    permission_key: 'invoices.delete_draft',
    module: 'invoices',
    action: 'delete_draft',
    description: 'Delete unissued draft invoices without affecting issued sequences',
    resource_type: 'invoice'
  },
  {
    permission_key: 'invoices.export',
    module: 'invoices',
    action: 'export',
    description: 'Export invoice PDFs, JSON payloads, and billing schedules',
    resource_type: 'invoice'
  },
  {
    permission_key: 'invoices.manage_numbering',
    module: 'invoices',
    action: 'manage_numbering',
    description: 'Configure organization invoice numbering prefixes, formats, and financial year reset policies',
    resource_type: 'invoice_config'
  },

  // --- Payments Domain ---
  {
    permission_key: 'payments.read',
    module: 'payments',
    action: 'read',
    description: 'View incoming customer payment records, receipts, and allocations',
    resource_type: 'payment'
  },
  {
    permission_key: 'payments.create',
    module: 'payments',
    action: 'create',
    description: 'Create and record new customer payment transactions',
    resource_type: 'payment'
  },
  {
    permission_key: 'payments.record',
    module: 'payments',
    action: 'record',
    description: 'Record received customer payments across supported channels',
    resource_type: 'payment'
  },
  {
    permission_key: 'payments.allocate',
    module: 'payments',
    action: 'allocate',
    description: 'Allocate recorded payments against outstanding invoices',
    resource_type: 'payment'
  },
  {
    permission_key: 'payments.reverse',
    module: 'payments',
    action: 'reverse',
    description: 'Reverse recorded payments or issued receipts (Sensitive financial action)',
    resource_type: 'payment'
  },
  {
    permission_key: 'payments.refund',
    module: 'payments',
    action: 'refund',
    description: 'Process customer payment refunds (Sensitive financial action)',
    resource_type: 'payment'
  },
  {
    permission_key: 'payments.export',
    module: 'payments',
    action: 'export',
    description: 'Export payment records, receipts, and allocation ledgers',
    resource_type: 'payment'
  },
  {
    permission_key: 'payments.view_customer_history',
    module: 'payments',
    action: 'view_customer_history',
    description: 'View complete payment and reconciliation history for a customer',
    resource_type: 'payment'
  },

  // --- Reconciliation Domain ---
  {
    permission_key: 'reconciliation.read',
    module: 'reconciliation',
    action: 'read',
    description: 'View bank statement matching records and ledger balances',
    resource_type: 'reconciliation'
  },
  {
    permission_key: 'reconciliation.create',
    module: 'reconciliation',
    action: 'create',
    description: 'Initiate automated and manual bank statement reconciliation',
    resource_type: 'reconciliation'
  },
  {
    permission_key: 'reconciliation.approve',
    module: 'reconciliation',
    action: 'approve',
    description: 'Approve reconciled items and trigger general ledger postings',
    resource_type: 'reconciliation'
  },
  {
    permission_key: 'reconciliation.bank_accounts.manage',
    module: 'reconciliation',
    action: 'bank_accounts.manage',
    description: 'Create, update, and manage tenant bank account configurations',
    resource_type: 'reconciliation'
  },
  {
    permission_key: 'reconciliation.statements.upload',
    module: 'reconciliation',
    action: 'statements.upload',
    description: 'Upload bank statement files (CSV, MT940, etc.) for import',
    resource_type: 'reconciliation'
  },
  {
    permission_key: 'reconciliation.statements.process',
    module: 'reconciliation',
    action: 'statements.process',
    description: 'Trigger parsing, validation, and ingestion of bank statements',
    resource_type: 'reconciliation'
  },
  {
    permission_key: 'reconciliation.matches.view',
    module: 'reconciliation',
    action: 'matches.view',
    description: 'View suggested and confirmed bank-to-payment match candidates',
    resource_type: 'reconciliation'
  },
  {
    permission_key: 'reconciliation.matches.create',
    module: 'reconciliation',
    action: 'matches.create',
    description: 'Execute automatic matching or create manual match links',
    resource_type: 'reconciliation'
  },
  {
    permission_key: 'reconciliation.matches.approve',
    module: 'reconciliation',
    action: 'matches.approve',
    description: 'Formally approve candidate matches for financial settlement',
    resource_type: 'reconciliation'
  },
  {
    permission_key: 'reconciliation.matches.reverse',
    module: 'reconciliation',
    action: 'matches.reverse',
    description: 'Reverse confirmed or approved reconciliation matches',
    resource_type: 'reconciliation'
  },
  {
    permission_key: 'reconciliation.exceptions.manage',
    module: 'reconciliation',
    action: 'exceptions.manage',
    description: 'Investigate, assign, classify, and resolve reconciliation exceptions',
    resource_type: 'reconciliation'
  },
  {
    permission_key: 'reconciliation.sessions.complete',
    module: 'reconciliation',
    action: 'sessions.complete',
    description: 'Mark reconciliation sessions as completed for managerial review',
    resource_type: 'reconciliation'
  },
  {
    permission_key: 'reconciliation.sessions.approve',
    module: 'reconciliation',
    action: 'sessions.approve',
    description: 'Provide final managerial or owner sign-off and approval on sessions',
    resource_type: 'reconciliation'
  },
  {
    permission_key: 'reconciliation.reports.export',
    module: 'reconciliation',
    action: 'reports.export',
    description: 'Export reconciliation summaries, discrepancies, and unmatched reports',
    resource_type: 'reconciliation'
  },

  // --- Collections & Cash Recovery Domain ---
  {
    permission_key: 'collections.read',
    module: 'collections',
    action: 'read',
    description: 'View collection queues, aging receivables, and debtor notes',
    resource_type: 'collection'
  },
  {
    permission_key: 'collections.assign',
    module: 'collections',
    action: 'assign',
    description: 'Assign customer collection cases to collections agents',
    resource_type: 'collection'
  },
  {
    permission_key: 'collections.manage_promises',
    module: 'collections',
    action: 'manage_promises',
    description: 'Record and track payment promises and follow-up schedules',
    resource_type: 'collection'
  },
  {
    permission_key: 'collections.cases.create',
    module: 'collections',
    action: 'cases.create',
    description: 'Create and open customer or invoice collection cases',
    resource_type: 'collection'
  },
  {
    permission_key: 'collections.cases.update',
    module: 'collections',
    action: 'cases.update',
    description: 'Update collection case details, notes, priority, and next follow-up dates',
    resource_type: 'collection'
  },
  {
    permission_key: 'collections.cases.assign',
    module: 'collections',
    action: 'cases.assign',
    description: 'Assign or reassign collection cases to debt recovery agents',
    resource_type: 'collection'
  },
  {
    permission_key: 'collections.cases.close',
    module: 'collections',
    action: 'cases.close',
    description: 'Formally close resolved, settled, or administratively closed collection cases',
    resource_type: 'collection'
  },
  {
    permission_key: 'collections.tasks.create',
    module: 'collections',
    action: 'tasks.create',
    description: 'Create manual and scheduled recovery tasks and reminders',
    resource_type: 'collection'
  },
  {
    permission_key: 'collections.tasks.update',
    module: 'collections',
    action: 'tasks.update',
    description: 'Complete, cancel, reassign, or modify collection recovery tasks',
    resource_type: 'collection'
  },
  {
    permission_key: 'collections.promises.create',
    module: 'collections',
    action: 'promises.create',
    description: 'Log formal customer promise-to-pay commitments',
    resource_type: 'collection'
  },
  {
    permission_key: 'collections.promises.manage',
    module: 'collections',
    action: 'promises.manage',
    description: 'Cancel, update, and manage promise-to-pay records and tracking',
    resource_type: 'collection'
  },
  {
    permission_key: 'collections.disputes.create',
    module: 'collections',
    action: 'disputes.create',
    description: 'Log and open customer invoice dispute cases',
    resource_type: 'collection'
  },
  {
    permission_key: 'collections.disputes.manage',
    module: 'collections',
    action: 'disputes.manage',
    description: 'Review, assign, update, and resolve collection disputes',
    resource_type: 'collection'
  },
  {
    permission_key: 'collections.rules.manage',
    module: 'collections',
    action: 'rules.manage',
    description: 'Configure and govern automated collection trigger-action workflow rules',
    resource_type: 'collection'
  },
  {
    permission_key: 'collections.reports.view',
    module: 'collections',
    action: 'reports.view',
    description: 'View receivables aging analysis, collector performance, and recovery metrics',
    resource_type: 'collection'
  },
  {
    permission_key: 'collections.reports.export',
    module: 'collections',
    action: 'reports.export',
    description: 'Export collection portfolios, aging ledgers, and recovery audit reports',
    resource_type: 'collection'
  },

  // --- Financial & Operational Reports ---
  {
    permission_key: 'reports.read',
    module: 'reports',
    action: 'read',
    description: 'Access and view receivables aging, DSO, and cash flow analytics',
    resource_type: 'report'
  },
  {
    permission_key: 'reports.export',
    module: 'reports',
    action: 'export',
    description: 'Export financial reports and raw accounting ledgers',
    resource_type: 'report'
  },

  // --- Members & Organization Governance ---
  {
    permission_key: 'members.read',
    module: 'members',
    action: 'read',
    description: 'View organization member list and contact details',
    resource_type: 'member'
  },
  {
    permission_key: 'members.invite',
    module: 'members',
    action: 'invite',
    description: 'Send invitation tokens to onboard new team members',
    resource_type: 'member'
  },
  {
    permission_key: 'members.remove',
    module: 'members',
    action: 'remove',
    description: 'Suspend or remove members from the organization',
    resource_type: 'member'
  },

  // --- Roles & Access Control Governance ---
  {
    permission_key: 'roles.read',
    module: 'roles',
    action: 'read',
    description: 'Inspect system role templates and custom organization roles',
    resource_type: 'role'
  },
  {
    permission_key: 'roles.create',
    module: 'roles',
    action: 'create',
    description: 'Create custom organization roles and configure permissions',
    resource_type: 'role'
  },
  {
    permission_key: 'roles.update',
    module: 'roles',
    action: 'update',
    description: 'Update display name, description, and permission mappings of custom roles',
    resource_type: 'role'
  },
  {
    permission_key: 'roles.delete',
    module: 'roles',
    action: 'delete',
    description: 'Archive custom organization roles',
    resource_type: 'role'
  },
  {
    permission_key: 'roles.assign',
    module: 'roles',
    action: 'assign',
    description: 'Assign or revoke roles for organization members',
    resource_type: 'role'
  },
  {
    permission_key: 'roles.manage',
    module: 'roles',
    action: 'manage',
    description: 'Full administrative governance over roles and authorization policies',
    resource_type: 'role'
  },

  // --- Organization Settings ---
  {
    permission_key: 'organization.settings.read',
    module: 'organization',
    action: 'settings.read',
    description: 'View organization configuration, currency, and timezone settings',
    resource_type: 'settings'
  },
  {
    permission_key: 'organization.settings.update',
    module: 'organization',
    action: 'settings.update',
    description: 'Update organization operational preferences and compliance profile',
    resource_type: 'settings'
  },

  // --- Products & Service Catalogue Domain ---
  { permission_key: 'products.read', module: 'products', action: 'read', description: 'View products, services, and SKU catalogue listings', resource_type: 'product' },
  { permission_key: 'products.create', module: 'products', action: 'create', description: 'Create new product and service catalogue entries', resource_type: 'product' },
  { permission_key: 'products.update', module: 'products', action: 'update', description: 'Modify product descriptions, classifications, and details', resource_type: 'product' },
  { permission_key: 'products.archive', module: 'products', action: 'archive', description: 'Soft-archive products from active catalogue use', resource_type: 'product' },
  { permission_key: 'products.restore', module: 'products', action: 'restore', description: 'Restore previously archived catalogue products', resource_type: 'product' },
  { permission_key: 'products.export', module: 'products', action: 'export', description: 'Export product catalogue entries, price lists, and inventory classifications', resource_type: 'product' },
  { permission_key: 'products.price.read', module: 'products', action: 'price.read', description: 'View selling price and historical selling price trends', resource_type: 'product' },
  { permission_key: 'products.price.update', module: 'products', action: 'price.update', description: 'Update product catalogue selling prices', resource_type: 'product' },
  { permission_key: 'products.cost.read', module: 'products', action: 'cost.read', description: 'View confidential purchase/reference product costs', resource_type: 'product' },
  { permission_key: 'products.cost.update', module: 'products', action: 'cost.update', description: 'Update confidential purchase/reference product costs', resource_type: 'product' },
  { permission_key: 'products.categories.read', module: 'products', action: 'categories.read', description: 'View product category hierarchy', resource_type: 'category' },
  { permission_key: 'products.categories.manage', module: 'products', action: 'categories.manage', description: 'Create, update, and archive product categories', resource_type: 'category' },
  { permission_key: 'products.units.read', module: 'products', action: 'units.read', description: 'View units of measurement', resource_type: 'unit' },
  { permission_key: 'products.units.manage', module: 'products', action: 'units.manage', description: 'Create, update, and manage custom units of measurement', resource_type: 'unit' },
  { permission_key: 'products.tax.read', module: 'products', action: 'tax.read', description: 'View tax classifications and rates', resource_type: 'tax_category' },
  { permission_key: 'products.tax.manage', module: 'products', action: 'tax.manage', description: 'Create, update, and manage tax classifications', resource_type: 'tax_category' },
  { permission_key: 'products.duplicates.check', module: 'products', action: 'duplicates.check', description: 'Check for potential duplicate catalogue entries', resource_type: 'product' },
  { permission_key: 'products.activity.read', module: 'products', action: 'activity.read', description: 'View product catalogue activity and audit history', resource_type: 'product' },

  // --- Communications Domain (Module 11) ---
  { permission_key: 'communications.read', module: 'communications', action: 'read', description: 'View communications, delivery status, and message history', resource_type: 'communication' },
  { permission_key: 'communications.send', module: 'communications', action: 'send', description: 'Request, schedule, and send customer and internal communications', resource_type: 'communication' },
  { permission_key: 'communications.manage', module: 'communications', action: 'manage', description: 'Cancel, retry, and administer queued communications', resource_type: 'communication' },
  { permission_key: 'communications.templates.read', module: 'communications', action: 'templates.read', description: 'View message templates across channels and languages', resource_type: 'template' },
  { permission_key: 'communications.templates.manage', module: 'communications', action: 'templates.manage', description: 'Create, update, activate, and archive message templates', resource_type: 'template' },
  { permission_key: 'communications.preferences.read', module: 'communications', action: 'preferences.read', description: 'View customer communication preferences and consent status', resource_type: 'preference' },
  { permission_key: 'communications.preferences.manage', module: 'communications', action: 'preferences.manage', description: 'Record consent, update preferences, and process opt-outs', resource_type: 'preference' },

  // --- Intelligence & Copilot Domain (Module 12) ---
  { permission_key: 'intelligence.read', module: 'intelligence', action: 'read', description: 'View intelligence dashboard, risk scores, forecasts, and analytics', resource_type: 'intelligence' },
  { permission_key: 'intelligence.copilot', module: 'intelligence', action: 'copilot', description: 'Interact with the Cash Recovery Copilot conversational agent', resource_type: 'intelligence' },
  { permission_key: 'intelligence.recommendations.manage', module: 'intelligence', action: 'recommendations.manage', description: 'Accept, dismiss, defer, and manage intelligence recommendations', resource_type: 'recommendation' },
  { permission_key: 'intelligence.forecasts.manage', module: 'intelligence', action: 'forecasts.manage', description: 'Generate cash recovery forecasts and run what-if simulations', resource_type: 'forecast' },

  // --- Audit & Compliance Domain (Module 13) ---
  { permission_key: 'audit.read', module: 'audit', action: 'read', description: 'View audit logs, event details, and compliance summaries', resource_type: 'audit' },
  { permission_key: 'audit.export', module: 'audit', action: 'export', description: 'Export audit events and compliance records to CSV or JSON', resource_type: 'audit' },
  { permission_key: 'audit.verify', module: 'audit', action: 'verify', description: 'Perform cryptographic integrity verification on hash chains', resource_type: 'audit' },

  // --- In-App Notifications Domain (Module 14) ---
  { permission_key: 'notifications.read', module: 'notifications', action: 'read', description: 'View in-app notifications and user alert feeds', resource_type: 'notification' },
  { permission_key: 'notifications.manage', module: 'notifications', action: 'manage', description: 'Mark read, archive, and manage notification states', resource_type: 'notification' },
  { permission_key: 'notifications.preferences.read', module: 'notifications', action: 'preferences.read', description: 'View user alert delivery preferences and categories', resource_type: 'notification_preference' },
  { permission_key: 'notifications.preferences.manage', module: 'notifications', action: 'preferences.manage', description: 'Configure notification channels, quiet hours, and alerts', resource_type: 'notification_preference' },

  // --- Platform Governance Domain (Module 15) ---
  { permission_key: 'platform.manage', module: 'platform', action: 'manage', description: 'Platform administration, cross-tenant telemetry, and system maintenance', resource_type: 'platform' },

  // --- Credit Notes Domain (Module 17) ---
  { permission_key: 'credit_notes.read', module: 'credit_notes', action: 'read', description: 'View credit notes, line snapshots, and invoice credit eligibility', resource_type: 'credit_note' },
  { permission_key: 'credit_notes.create', module: 'credit_notes', action: 'create', description: 'Draft new credit notes against eligible issued invoices', resource_type: 'credit_note' },
  { permission_key: 'credit_notes.update', module: 'credit_notes', action: 'update', description: 'Modify draft credit notes prior to approval/issuance', resource_type: 'credit_note' },
  { permission_key: 'credit_notes.submit', module: 'credit_notes', action: 'submit', description: 'Submit draft credit notes for approval', resource_type: 'credit_note' },
  { permission_key: 'credit_notes.approve', module: 'credit_notes', action: 'approve', description: 'Approve or reject pending credit notes', resource_type: 'credit_note' },
  { permission_key: 'credit_notes.issue', module: 'credit_notes', action: 'issue', description: 'Finalize and issue approved credit notes with sequential numbers', resource_type: 'credit_note' },
  { permission_key: 'credit_notes.apply', module: 'credit_notes', action: 'apply', description: 'Apply issued credit notes against outstanding invoice balances', resource_type: 'credit_note' },
  { permission_key: 'credit_notes.void', module: 'credit_notes', action: 'void', description: 'Void unapplied credit notes with audit trail', resource_type: 'credit_note' },
  { permission_key: 'credit_notes.export', module: 'credit_notes', action: 'export', description: 'Export credit note PDFs and structured records', resource_type: 'credit_note' },
  { permission_key: 'credit_notes.manage_config', module: 'credit_notes', action: 'manage_config', description: 'Configure credit note approval thresholds and numbering prefixes', resource_type: 'credit_note_config' },

  // --- Reporting Domain (Module 19) ---
  { permission_key: 'reports.run', module: 'reports', action: 'run', description: 'Execute live and snapshot business reports', resource_type: 'report' },
  { permission_key: 'reports.manage_definitions', module: 'reports', action: 'manage_definitions', description: 'Create and manage custom report definitions', resource_type: 'report_definition' },
  { permission_key: 'reports.schedule', module: 'reports', action: 'schedule', description: 'Create scheduled recurring report deliveries', resource_type: 'report_schedule' },
  { permission_key: 'reports.manage_schedules', module: 'reports', action: 'manage_schedules', description: 'Pause, update, and delete scheduled reports', resource_type: 'report_schedule' },
  { permission_key: 'reports.download', module: 'reports', action: 'download', description: 'Download generated report files (CSV, XLSX, PDF, JSON)', resource_type: 'report_execution' },

  // --- Workflow & Approvals Domain (Module 20) ---
  { permission_key: 'workflows.read', module: 'workflows', action: 'read', description: 'View workflow definitions, instances, tasks, and SLA metrics', resource_type: 'workflow' },
  { permission_key: 'workflows.manage', module: 'workflows', action: 'manage', description: 'Create, version, and configure workflow definitions and escalations', resource_type: 'workflow_definition' },
  { permission_key: 'workflows.start', module: 'workflows', action: 'start', description: 'Initiate workflow instances for business entities', resource_type: 'workflow_instance' },
  { permission_key: 'workflows.approve', module: 'workflows', action: 'approve', description: 'Approve, reject, or request changes on assigned workflow tasks', resource_type: 'workflow_task' },
  { permission_key: 'workflows.reassign', module: 'workflows', action: 'reassign', description: 'Reassign pending workflow approval tasks to another user or role', resource_type: 'workflow_task' },
  { permission_key: 'workflows.cancel', module: 'workflows', action: 'cancel', description: 'Cancel running workflow instances', resource_type: 'workflow_instance' },
  { permission_key: 'workflows.admin_override', module: 'workflows', action: 'admin_override', description: 'Perform audited administrative overrides on blocked workflows', resource_type: 'workflow_instance' },

  // --- File Storage Domain (Module 21) ---
  { permission_key: 'files.upload', module: 'files', action: 'upload', description: 'Upload files and create upload sessions', resource_type: 'file' },
  { permission_key: 'files.read', module: 'files', action: 'read', description: 'View file metadata, versions, and storage usage', resource_type: 'file' },
  { permission_key: 'files.download', module: 'files', action: 'download', description: 'Download authorized files', resource_type: 'file' },
  { permission_key: 'files.manage', module: 'files', action: 'manage', description: 'Restore and manage file lifecycle', resource_type: 'file' },
  { permission_key: 'files.archive', module: 'files', action: 'archive', description: 'Archive stored files', resource_type: 'file' },
  { permission_key: 'files.delete', module: 'files', action: 'delete', description: 'Soft delete files subject to retention rules', resource_type: 'file' },
  { permission_key: 'files.share', module: 'files', action: 'share', description: 'Create and revoke expiring file shares', resource_type: 'file_share' },
  { permission_key: 'files.verify_integrity', module: 'files', action: 'verify_integrity', description: 'Run SHA-256 integrity checks on stored objects', resource_type: 'file' },
  { permission_key: 'files.manage_retention', module: 'files', action: 'manage_retention', description: 'Manage legal holds and retention overrides', resource_type: 'file' },

  // --- Subscriptions Domain (Module 22) ---
  { permission_key: 'subscriptions.read', module: 'subscriptions', action: 'read', description: 'View current subscription, plan limits, usage, and billing history', resource_type: 'subscription' },
  { permission_key: 'subscriptions.manage', module: 'subscriptions', action: 'manage', description: 'Subscribe to plans, start trials, and reactivate subscriptions', resource_type: 'subscription' },
  { permission_key: 'subscriptions.upgrade', module: 'subscriptions', action: 'upgrade', description: 'Upgrade organization subscription plan', resource_type: 'subscription' },
  { permission_key: 'subscriptions.downgrade', module: 'subscriptions', action: 'downgrade', description: 'Schedule end-of-cycle subscription downgrade', resource_type: 'subscription' },
  { permission_key: 'subscriptions.cancel', module: 'subscriptions', action: 'cancel', description: 'Cancel organization subscription', resource_type: 'subscription' },
  { permission_key: 'subscriptions.manage_billing', module: 'subscriptions', action: 'manage_billing', description: 'Manage subscription billing and payment confirmations', resource_type: 'subscription_billing' },
  { permission_key: 'subscriptions.manage_entitlements', module: 'subscriptions', action: 'manage_entitlements', description: 'Record usage updates and inspect entitlements', resource_type: 'subscription_entitlement' },
  { permission_key: 'subscriptions.manage_plans', module: 'subscriptions', action: 'manage_plans', description: 'Platform administration of global SaaS plans', resource_type: 'subscription_plan' },
  { permission_key: 'subscriptions.manage_overrides', module: 'subscriptions', action: 'manage_overrides', description: 'Grant authorized organization entitlement overrides', resource_type: 'subscription_entitlement' },

  // --- Platform Admin Domain (Module 23) ---
  { permission_key: 'platform.organizations.read', module: 'platform', action: 'organizations.read', description: 'View platform organization directory', resource_type: 'platform_organization' },
  { permission_key: 'platform.organizations.suspend', module: 'platform', action: 'organizations.suspend', description: 'Suspend organizations with mandatory reason', resource_type: 'platform_organization' },
  { permission_key: 'platform.organizations.reactivate', module: 'platform', action: 'organizations.reactivate', description: 'Reactivate suspended organizations', resource_type: 'platform_organization' },
  { permission_key: 'platform.subscriptions.read', module: 'platform', action: 'subscriptions.read', description: 'View platform subscription plans and metrics', resource_type: 'platform_subscription' },
  { permission_key: 'platform.subscriptions.manage', module: 'platform', action: 'subscriptions.manage', description: 'Manage platform subscription overrides', resource_type: 'platform_subscription' },
  { permission_key: 'platform.features.read', module: 'platform', action: 'features.read', description: 'View platform feature flags and history', resource_type: 'platform_feature_flag' },
  { permission_key: 'platform.features.manage', module: 'platform', action: 'features.manage', description: 'Create, enable, disable, and rollback feature flags', resource_type: 'platform_feature_flag' },
  { permission_key: 'platform.configuration.read', module: 'platform', action: 'configuration.read', description: 'View non-secret platform configuration', resource_type: 'platform_configuration' },
  { permission_key: 'platform.configuration.manage', module: 'platform', action: 'configuration.manage', description: 'Update and rollback platform configuration', resource_type: 'platform_configuration' },
  { permission_key: 'platform.operations.read', module: 'platform', action: 'operations.read', description: 'View platform service health and operational telemetry', resource_type: 'platform_operations' },
  { permission_key: 'platform.support.create', module: 'platform', action: 'support.create', description: 'Create and note platform support cases', resource_type: 'platform_support_case' },
  { permission_key: 'platform.support.manage', module: 'platform', action: 'support.manage', description: 'Assign, escalate, and resolve support cases', resource_type: 'platform_support_case' },
  { permission_key: 'platform.security.read', module: 'platform', action: 'security.read', description: 'View platform security signals and incidents', resource_type: 'platform_security' },
  { permission_key: 'platform.security.manage', module: 'platform', action: 'security.manage', description: 'Investigate and update platform security incidents', resource_type: 'platform_security' },
  { permission_key: 'platform.audit.read', module: 'platform', action: 'audit.read', description: 'View platform administrative audit logs', resource_type: 'platform_audit' },
  { permission_key: 'platform.admins.manage', module: 'platform', action: 'admins.manage', description: 'Manage platform administrator profiles and roles', resource_type: 'platform_admin' },
  { permission_key: 'platform.break_glass.request', module: 'platform', action: 'break_glass.request', description: 'Request scoped time-limited break-glass access', resource_type: 'platform_break_glass' },
  { permission_key: 'platform.break_glass.approve', module: 'platform', action: 'break_glass.approve', description: 'Approve or revoke break-glass access requests', resource_type: 'platform_break_glass' },
  { permission_key: 'analytics.read', module: 'analytics', action: 'read', description: 'View organization analytics KPIs and trends', resource_type: 'analytics' },
  { permission_key: 'forecasting.read', module: 'forecasting', action: 'read', description: 'View cash-flow and receivables forecasts', resource_type: 'forecast' },
  { permission_key: 'forecasting.create', module: 'forecasting', action: 'create', description: 'Run cash-flow forecast simulations', resource_type: 'forecast' },
  { permission_key: 'imports.read', module: 'imports', action: 'read', description: 'View bulk import jobs and validation results', resource_type: 'import' },
  { permission_key: 'imports.create', module: 'imports', action: 'create', description: 'Upload and commit bulk data imports', resource_type: 'import' },
  { permission_key: 'exports.read', module: 'exports', action: 'read', description: 'View and download organization exports', resource_type: 'export' },
  { permission_key: 'exports.create', module: 'exports', action: 'create', description: 'Create CSV, Excel, and PDF export jobs', resource_type: 'export' }
]);

export const VALID_PERMISSION_KEYS = new Set(
  PERMISSION_CATALOGUE.map((p) => p.permission_key)
);

/**
 * Normalizes permission keys across colon (:), hyphen (-), and dot (.) formats.
 * e.g. 'invoices:issue' -> 'invoices.issue', 'products:manage-pricing' -> 'products.price.update'
 */
export function normalizePermissionKey(key) {
  if (!key || typeof key !== 'string') return '';
  const cleaned = key.trim().toLowerCase().replace(/:/g, '.').replace(/-/g, '_');
  // Handle common prompt semantic aliases
  if (cleaned === 'products.manage_pricing') return 'products.price.update';
  if (cleaned === 'audit.verify_integrity') return 'audit.verify';
  if (cleaned === 'notifications.manage_preferences') return 'notifications.preferences.manage';
  if (cleaned === 'invoices.issue_draft') return 'invoices.issue';
  return cleaned;
}
