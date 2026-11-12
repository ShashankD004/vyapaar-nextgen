export const INVOICE_STATUSES = Object.freeze({
  DRAFT: 'draft',
  ISSUED: 'issued',
  PARTIALLY_PAID: 'partially_paid',
  PAID: 'paid',
  VOIDED: 'voided'
});

export const SUPPLY_TYPES = Object.freeze({
  INTRA_STATE: 'intra_state', // CGST + SGST (50/50 split)
  INTER_STATE: 'inter_state', // IGST (100%)
  EXPORT: 'export'            // Zero rated
});

export const DISCOUNT_TYPES = Object.freeze({
  NONE: 'none',
  PERCENTAGE: 'percentage',
  FIXED: 'fixed'
});

export const INVOICE_ACTIVITY_TYPES = Object.freeze({
  INVOICE_CREATED: 'invoice.created',
  INVOICE_UPDATED: 'invoice.updated',
  INVOICE_ISSUED: 'invoice.issued',
  INVOICE_VOIDED: 'invoice.voided',
  INVOICE_REVISED_DRAFT_CREATED: 'invoice.revised_draft_created',
  INVOICE_PAYMENT_STATUS_SYNCED: 'invoice.payment_status_synced',
  INVOICE_CREDIT_APPLIED: 'invoice.credit_applied',
  INVOICE_DRAFT_DELETED: 'invoice.draft_deleted'
});
