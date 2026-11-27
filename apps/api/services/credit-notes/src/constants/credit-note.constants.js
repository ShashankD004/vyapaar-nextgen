export const CREDIT_NOTE_STATUSES = Object.freeze({
  DRAFT: 'DRAFT',
  PENDING_APPROVAL: 'PENDING_APPROVAL',
  APPROVED: 'APPROVED',
  ISSUED: 'ISSUED',
  PARTIALLY_APPLIED: 'PARTIALLY_APPLIED',
  FULLY_APPLIED: 'FULLY_APPLIED',
  VOIDED: 'VOIDED'
});

export const CREDIT_NOTE_REASON_CODES = Object.freeze([
  'goods_returned',
  'service_cancelled',
  'pricing_error',
  'post_sale_discount',
  'quantity_correction',
  'tax_correction',
  'commercial_adjustment'
]);

export const SUPPLY_TYPES = Object.freeze({
  INTRA_STATE: 'intra_state',
  INTER_STATE: 'inter_state',
  EXPORT: 'export'
});

export const ELIGIBLE_INVOICE_STATUSES = Object.freeze([
  'issued',
  'partially_paid',
  'paid',
  'overdue'
]);

export const VALID_STATE_TRANSITIONS = Object.freeze({
  [CREDIT_NOTE_STATUSES.DRAFT]: new Set([
    CREDIT_NOTE_STATUSES.PENDING_APPROVAL,
    CREDIT_NOTE_STATUSES.ISSUED,
    CREDIT_NOTE_STATUSES.VOIDED
  ]),
  [CREDIT_NOTE_STATUSES.PENDING_APPROVAL]: new Set([
    CREDIT_NOTE_STATUSES.APPROVED,
    CREDIT_NOTE_STATUSES.DRAFT, // rejected back to draft
    CREDIT_NOTE_STATUSES.VOIDED
  ]),
  [CREDIT_NOTE_STATUSES.APPROVED]: new Set([
    CREDIT_NOTE_STATUSES.ISSUED,
    CREDIT_NOTE_STATUSES.VOIDED
  ]),
  [CREDIT_NOTE_STATUSES.ISSUED]: new Set([
    CREDIT_NOTE_STATUSES.PARTIALLY_APPLIED,
    CREDIT_NOTE_STATUSES.FULLY_APPLIED,
    CREDIT_NOTE_STATUSES.VOIDED
  ]),
  [CREDIT_NOTE_STATUSES.PARTIALLY_APPLIED]: new Set([
    CREDIT_NOTE_STATUSES.FULLY_APPLIED
  ]),
  [CREDIT_NOTE_STATUSES.FULLY_APPLIED]: new Set([]),
  [CREDIT_NOTE_STATUSES.VOIDED]: new Set([])
});

export const CREDIT_NOTE_ACTIVITY_TYPES = Object.freeze({
  CREATED: 'credit_note.created',
  UPDATED: 'credit_note.updated',
  SUBMITTED: 'credit_note.submitted',
  APPROVED: 'credit_note.approved',
  REJECTED: 'credit_note.rejected',
  ISSUED: 'credit_note.issued',
  APPLIED: 'credit_note.applied',
  VOIDED: 'credit_note.voided'
});

export const CURRENCY_SCALES = Object.freeze({
  JPY: 0,
  KRW: 0,
  KWD: 3,
  BHD: 3,
  OMR: 3,
  INR: 2,
  USD: 2,
  EUR: 2,
  GBP: 2
});

export function getCurrencyScale(currency = 'INR') {
  return CURRENCY_SCALES[String(currency).toUpperCase()] ?? 2;
}
