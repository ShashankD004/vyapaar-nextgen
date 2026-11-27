export const REPORT_CATEGORIES = Object.freeze([
  'financial',
  'collections',
  'reconciliation',
  'customers',
  'products',
  'operational'
]);

export const REPORT_STATUSES = Object.freeze({
  QUEUED: 'QUEUED',
  RUNNING: 'RUNNING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
  EXPIRED: 'EXPIRED'
});

export const SYSTEM_REPORT_DEFINITIONS = Object.freeze([
  // --- A. Financial Reports ---
  {
    reportCode: 'ar_summary',
    name: 'Accounts Receivable Summary',
    description: 'Authoritative currency-grouped summary of billed, paid, credited, and outstanding receivables.',
    category: 'financial',
    sourceServices: ['invoices'],
    supportedFormats: ['json', 'csv', 'xlsx', 'pdf'],
    supportedFilters: ['dateFrom', 'dateTo', 'currency', 'customerId'],
    allowedColumns: ['currency', 'invoice_count', 'grand_total', 'paid_amount', 'credited_amount', 'outstanding_amount'],
    requiredPermissions: ['reports.read', 'invoices.read'],
    defaultSort: 'currency',
    isSystemReport: true,
    schemaVersion: '1.0.0'
  },
  {
    reportCode: 'ar_ageing',
    name: 'Accounts Receivable Ageing',
    description: '6-bucket overdue receivables ageing (Not Due, 1-30, 31-60, 61-90, 91-120, >120 days) grouped by currency.',
    category: 'financial',
    sourceServices: ['invoices'],
    supportedFormats: ['json', 'csv', 'xlsx', 'pdf'],
    supportedFilters: ['asOfDate', 'currency', 'customerId'],
    allowedColumns: ['currency', 'not_due', 'bucket_1_30', 'bucket_31_60', 'bucket_61_90', 'bucket_91_120', 'bucket_over_120', 'total_outstanding'],
    requiredPermissions: ['reports.read', 'invoices.read'],
    defaultSort: 'currency',
    isSystemReport: true,
    schemaVersion: '1.0.0'
  },
  {
    reportCode: 'outstanding_invoices',
    name: 'Outstanding Invoices Register',
    description: 'Detailed list of unpaid and partially paid invoices with authoritative balance_due.',
    category: 'financial',
    sourceServices: ['invoices'],
    supportedFormats: ['json', 'csv', 'xlsx', 'pdf'],
    supportedFilters: ['dateFrom', 'dateTo', 'currency', 'customerId', 'status'],
    allowedColumns: ['invoice_number', 'customer_name', 'issue_date', 'due_date', 'currency', 'grand_total', 'paid_amount', 'credited_amount', 'balance_due', 'days_overdue', 'status'],
    requiredPermissions: ['reports.read', 'invoices.read'],
    defaultSort: 'due_date',
    isSystemReport: true,
    schemaVersion: '1.0.0'
  },
  {
    reportCode: 'invoice_register',
    name: 'Invoice Register',
    description: 'Complete sales invoice register for a period with GST tax and settlement breakdown.',
    category: 'financial',
    sourceServices: ['invoices'],
    supportedFormats: ['json', 'csv', 'xlsx', 'pdf'],
    supportedFilters: ['dateFrom', 'dateTo', 'currency', 'customerId', 'status'],
    allowedColumns: ['invoice_number', 'customer_name', 'customer_gstin', 'issue_date', 'due_date', 'currency', 'subtotal', 'tax_total', 'grand_total', 'credited_amount', 'paid_amount', 'balance_due', 'status'],
    requiredPermissions: ['reports.read', 'invoices.read'],
    defaultSort: 'issue_date',
    isSystemReport: true,
    schemaVersion: '1.0.0'
  },
  {
    reportCode: 'payments_received',
    name: 'Payments Received & Allocation Summary',
    description: 'Distinguishes payments received, allocated, unallocated, reversed, and refunded.',
    category: 'financial',
    sourceServices: ['payments'],
    supportedFormats: ['json', 'csv', 'xlsx', 'pdf'],
    supportedFilters: ['dateFrom', 'dateTo', 'currency', 'status'],
    allowedColumns: ['payment_reference', 'customer_name', 'payment_date', 'currency', 'amount', 'allocated_amount', 'unallocated_amount', 'payment_method', 'allocation_status', 'status'],
    requiredPermissions: ['reports.read', 'payments.read'],
    defaultSort: 'payment_date',
    isSystemReport: true,
    schemaVersion: '1.0.0'
  },
  {
    reportCode: 'unallocated_payments',
    name: 'Unallocated Payments Report',
    description: 'Received payments with remaining unallocated cash awaiting invoice settlement.',
    category: 'financial',
    sourceServices: ['payments'],
    supportedFormats: ['json', 'csv', 'xlsx', 'pdf'],
    supportedFilters: ['dateFrom', 'dateTo', 'currency'],
    allowedColumns: ['payment_reference', 'customer_name', 'payment_date', 'currency', 'amount', 'unallocated_amount', 'status'],
    requiredPermissions: ['reports.read', 'payments.read'],
    defaultSort: 'payment_date',
    isSystemReport: true,
    schemaVersion: '1.0.0'
  },
  {
    reportCode: 'credit_notes_register',
    name: 'Credit Notes & Adjustment Summary',
    description: 'Issued, applied, remaining unapplied, and voided credit notes (distinct from cash refunds).',
    category: 'financial',
    sourceServices: ['credit-notes'],
    supportedFormats: ['json', 'csv', 'xlsx', 'pdf'],
    supportedFilters: ['dateFrom', 'dateTo', 'currency', 'status'],
    allowedColumns: ['credit_note_number', 'invoice_number_snapshot', 'customer_name', 'issue_date', 'reason_code', 'currency', 'total_amount', 'applied_amount', 'remaining_credit_amount', 'status'],
    requiredPermissions: ['reports.read', 'credit_notes.read'],
    defaultSort: 'issue_date',
    isSystemReport: true,
    schemaVersion: '1.0.0'
  },
  // --- B. Collections Reports ---
  {
    reportCode: 'collections_performance',
    name: 'Collections Performance & Case Status',
    description: 'Active collection cases, priority scores, promise statuses, and recovery performance.',
    category: 'collections',
    sourceServices: ['collections'],
    supportedFormats: ['json', 'csv', 'xlsx', 'pdf'],
    supportedFilters: ['status', 'currency', 'agentId'],
    allowedColumns: ['case_number', 'customer_name', 'assigned_agent_name', 'priority_score', 'aging_bucket', 'promise_status', 'currency', 'outstanding_amount', 'status'],
    requiredPermissions: ['reports.read', 'collections.read'],
    defaultSort: 'priority_score',
    isSystemReport: true,
    schemaVersion: '1.0.0'
  },
  {
    reportCode: 'broken_promises',
    name: 'Broken Promises-to-Pay Report',
    description: 'Promises not fulfilled by scheduled due date (promises are never counted as cash received).',
    category: 'collections',
    sourceServices: ['collections'],
    supportedFormats: ['json', 'csv', 'xlsx', 'pdf'],
    supportedFilters: ['dateFrom', 'dateTo', 'currency'],
    allowedColumns: ['case_number', 'customer_name', 'promise_date', 'currency', 'promised_amount', 'status'],
    requiredPermissions: ['reports.read', 'collections.read'],
    defaultSort: 'promise_date',
    isSystemReport: true,
    schemaVersion: '1.0.0'
  },
  // --- C. Reconciliation Reports ---
  {
    reportCode: 'reconciliation_summary',
    name: 'Bank Reconciliation Completion Summary',
    description: 'Statement matching sessions, matched transactions, and open discrepancy exceptions.',
    category: 'reconciliation',
    sourceServices: ['reconciliation'],
    supportedFormats: ['json', 'csv', 'xlsx', 'pdf'],
    supportedFilters: ['dateFrom', 'dateTo', 'status'],
    allowedColumns: ['session_reference', 'bank_account_name', 'statement_date', 'matched_count', 'exception_count', 'currency', 'matched_amount', 'status'],
    requiredPermissions: ['reports.read', 'reconciliation.read'],
    defaultSort: 'statement_date',
    isSystemReport: true,
    schemaVersion: '1.0.0'
  },
  // --- D. Customer Reports ---
  {
    reportCode: 'customer_outstanding',
    name: 'Customer Outstanding & Risk Summary',
    description: 'Customer receivables balances paired with authorized Intelligence risk bands.',
    category: 'customers',
    sourceServices: ['customers', 'invoices', 'intelligence'],
    supportedFormats: ['json', 'csv', 'xlsx', 'pdf'],
    supportedFilters: ['currency', 'status'],
    allowedColumns: ['customer_code', 'customer_name', 'city', 'state', 'currency', 'total_invoiced', 'total_outstanding', 'risk_band'],
    requiredPermissions: ['reports.read', 'customers.read'],
    defaultSort: 'total_outstanding',
    isSystemReport: true,
    schemaVersion: '1.0.0'
  },
  // --- E. Product Reports ---
  {
    reportCode: 'product_catalogue_tax',
    name: 'Product Catalogue & Tax Configuration Summary',
    description: 'Active goods/services catalogue, HSN/SAC codes, GST slabs, and inventory tracking flags.',
    category: 'products',
    sourceServices: ['products'],
    supportedFormats: ['json', 'csv', 'xlsx', 'pdf'],
    supportedFilters: ['status', 'productType'],
    allowedColumns: ['sku', 'name', 'product_type', 'hsn_sac_code', 'selling_price', 'currency', 'track_inventory', 'status'],
    requiredPermissions: ['reports.read', 'products.read'],
    defaultSort: 'sku',
    isSystemReport: true,
    schemaVersion: '1.0.0'
  },
  // --- F. Operational Reports ---
  {
    reportCode: 'workflow_execution_summary',
    name: 'Workflow Execution & Pending Approvals Summary',
    description: 'Orchestrated approval workflows, pending tasks, overdue escalations, and failure tracking.',
    category: 'operational',
    sourceServices: ['workflow'],
    supportedFormats: ['json', 'csv', 'xlsx', 'pdf'],
    supportedFilters: ['status', 'dateFrom', 'dateTo'],
    allowedColumns: ['workflow_code', 'business_reference_type', 'business_reference_id', 'status', 'current_step_id', 'started_at', 'completed_at'],
    requiredPermissions: ['reports.read'],
    defaultSort: 'started_at',
    isSystemReport: true,
    schemaVersion: '1.0.0'
  },
  {
    reportCode: 'audit_activity_summary',
    name: 'Audit & Operational Activity Summary',
    description: 'Tamper-evident audit activity overview across billing, payments, workflows, and exports.',
    category: 'operational',
    sourceServices: ['audit'],
    supportedFormats: ['json', 'csv', 'xlsx', 'pdf'],
    supportedFilters: ['dateFrom', 'dateTo', 'category'],
    allowedColumns: ['occurred_at', 'actor_display_name', 'action', 'category', 'service_name', 'outcome'],
    requiredPermissions: ['reports.read', 'audit.read'],
    defaultSort: 'occurred_at',
    isSystemReport: true,
    schemaVersion: '1.0.0'
  }
]);
