export const EXPORT_STATUSES = Object.freeze({
  QUEUED: 'QUEUED',
  PROCESSING: 'PROCESSING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
  EXPIRED: 'EXPIRED'
});

export const EXPORT_FORMATS = Object.freeze(['csv', 'xlsx', 'pdf', 'json']);

export const EXPORT_TEMPLATES = Object.freeze({
  customers: {
    exportType: 'customers',
    displayName: 'Customer Directory Export',
    sourceService: 'customers',
    requiredPermission: 'customers.export',
    fallbackPermission: 'customers.read',
    supportedFormats: ['csv', 'xlsx', 'pdf', 'json'],
    allowedColumns: [
      'customer_code',
      'name',
      'business_type',
      'gstin',
      'city',
      'state',
      'primary_email',
      'primary_phone',
      'status',
      'created_at'
    ],
    sensitiveColumns: {
      primary_email: 'customers.read',
      primary_phone: 'customers.read'
    }
  },
  products: {
    exportType: 'products',
    displayName: 'Product & Service Catalogue Export',
    sourceService: 'products',
    requiredPermission: 'products.export',
    fallbackPermission: 'products.read',
    supportedFormats: ['csv', 'xlsx', 'pdf', 'json'],
    allowedColumns: [
      'sku',
      'name',
      'product_type',
      'category_name',
      'unit_code',
      'selling_price',
      'purchase_cost',
      'currency',
      'tax_code',
      'hsn_sac_code',
      'status'
    ],
    sensitiveColumns: {
      purchase_cost: 'products.cost.read'
    }
  },
  invoices: {
    exportType: 'invoices',
    displayName: 'Sales Invoices Register',
    sourceService: 'invoices',
    requiredPermission: 'invoices.export',
    fallbackPermission: 'invoices.read',
    supportedFormats: ['csv', 'xlsx', 'pdf', 'json'],
    allowedColumns: [
      'invoice_number',
      'customer_name',
      'customer_gstin',
      'issue_date',
      'due_date',
      'currency',
      'subtotal',
      'tax_total',
      'grand_total',
      'credited_amount',
      'paid_amount',
      'balance_due',
      'status'
    ],
    sensitiveColumns: {}
  },
  payments: {
    exportType: 'payments',
    displayName: 'Payments & Receipts Ledger',
    sourceService: 'payments',
    requiredPermission: 'payments.export',
    fallbackPermission: 'payments.read',
    supportedFormats: ['csv', 'xlsx', 'pdf', 'json'],
    allowedColumns: [
      'payment_reference',
      'customer_name',
      'payment_date',
      'currency',
      'amount',
      'allocated_amount',
      'unallocated_amount',
      'allocation_status',
      'payment_method',
      'reference_number',
      'status'
    ],
    sensitiveColumns: {
      reference_number: 'payments.read'
    }
  },
  credit_notes: {
    exportType: 'credit_notes',
    displayName: 'Credit Notes Register',
    sourceService: 'credit-notes',
    requiredPermission: 'credit_notes.export',
    fallbackPermission: 'credit_notes.read',
    supportedFormats: ['csv', 'xlsx', 'pdf', 'json'],
    allowedColumns: [
      'credit_note_number',
      'invoice_number_snapshot',
      'customer_name',
      'issue_date',
      'reason_code',
      'currency',
      'taxable_amount',
      'tax_amount',
      'total_amount',
      'applied_amount',
      'remaining_credit_amount',
      'status'
    ],
    sensitiveColumns: {}
  },
  reconciliation: {
    exportType: 'reconciliation',
    displayName: 'Bank Reconciliation Summary',
    sourceService: 'reconciliation',
    requiredPermission: 'reconciliation.reports.export',
    fallbackPermission: 'reconciliation.read',
    supportedFormats: ['csv', 'xlsx', 'pdf', 'json'],
    allowedColumns: [
      'session_reference',
      'bank_account_name',
      'statement_date',
      'matched_count',
      'exception_count',
      'currency',
      'matched_amount',
      'status'
    ],
    sensitiveColumns: {}
  },
  collections: {
    exportType: 'collections',
    displayName: 'Collections Portfolio & Recovery Export',
    sourceService: 'collections',
    requiredPermission: 'collections.reports.export',
    fallbackPermission: 'collections.read',
    supportedFormats: ['csv', 'xlsx', 'pdf', 'json'],
    allowedColumns: [
      'case_number',
      'customer_name',
      'assigned_agent_name',
      'priority_score',
      'aging_bucket',
      'next_follow_up_date',
      'promise_status',
      'currency',
      'outstanding_amount',
      'status'
    ],
    sensitiveColumns: {}
  },
  communications: {
    exportType: 'communications',
    displayName: 'Communications Dispatch History',
    sourceService: 'communications',
    requiredPermission: 'communications.read',
    fallbackPermission: 'communications.read',
    supportedFormats: ['csv', 'xlsx', 'json'],
    allowedColumns: [
      'message_id',
      'customer_name',
      'channel',
      'language',
      'status',
      'sent_at',
      'correlation_id'
    ],
    sensitiveColumns: {}
  },
  audit: {
    exportType: 'audit',
    displayName: 'Tamper-Evident Audit Trail Export',
    sourceService: 'audit',
    requiredPermission: 'audit.export',
    fallbackPermission: 'audit.read',
    supportedFormats: ['csv', 'xlsx', 'pdf', 'json'],
    allowedColumns: [
      'occurred_at',
      'actor_display_name',
      'action',
      'category',
      'resource_type',
      'resource_id',
      'service_name',
      'outcome',
      'correlation_id'
    ],
    sensitiveColumns: {}
  },
  analytics: {
    exportType: 'analytics',
    displayName: 'Cash Recovery & Risk Analytics Export',
    sourceService: 'intelligence',
    requiredPermission: 'reports.export',
    fallbackPermission: 'intelligence.read',
    supportedFormats: ['csv', 'xlsx', 'pdf', 'json'],
    allowedColumns: [
      'invoice_number',
      'customer_name',
      'risk_score',
      'risk_band',
      'currency',
      'expected_recovery_amount',
      'assessed_at'
    ],
    sensitiveColumns: {}
  }
});

export function getExportTemplate(exportType) {
  return EXPORT_TEMPLATES[exportType] || null;
}
