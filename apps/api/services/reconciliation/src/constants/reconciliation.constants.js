export const BANK_ACCOUNT_TYPES = Object.freeze([
  'current',
  'savings',
  'escrow',
  'overdraft',
  'other'
]);

export const BANK_ACCOUNT_STATUSES = Object.freeze([
  'active',
  'inactive',
  'archived'
]);

export const STATEMENT_PROCESSING_STATUSES = Object.freeze([
  'uploaded',
  'validating',
  'processing',
  'processed',
  'failed',
  'cancelled'
]);

export const STATEMENT_RECONCILIATION_STATUSES = Object.freeze([
  'unreconciled',
  'partially_reconciled',
  'reconciled'
]);

export const STATEMENT_FORMATS = Object.freeze([
  'csv',
  'xlsx',
  'mt940',
  'camt053'
]);

export const TRANSACTION_TYPES = Object.freeze([
  'credit',
  'debit'
]);

export const TRANSACTION_MATCHING_STATUSES = Object.freeze([
  'unmatched',
  'matched',
  'partially_matched',
  'exception',
  'ignored'
]);

export const RECONCILIATION_SESSION_STATUSES = Object.freeze([
  'draft',
  'in_progress',
  'completed',
  'approved',
  'rejected'
]);

export const MATCH_TYPES = Object.freeze([
  'auto',
  'manual',
  'one_to_one',
  'one_to_many',
  'many_to_one'
]);

export const MATCH_STATUSES = Object.freeze([
  'suggested',
  'confirmed',
  'approved',
  'rejected',
  'reversed',
  'requires_review'
]);

export const MATCH_RULES = Object.freeze({
  EXACT_REFERENCE_AND_AMOUNT: 'EXACT_REFERENCE_AND_AMOUNT',
  EXACT_EXTERNAL_REFERENCE: 'EXACT_EXTERNAL_REFERENCE',
  AMOUNT_AND_DATE_WINDOW: 'AMOUNT_AND_DATE_WINDOW',
  PAYER_AND_AMOUNT: 'PAYER_AND_AMOUNT',
  MANUAL_USER_MATCH: 'MANUAL_USER_MATCH',
  SUGGESTED_CANDIDATE: 'SUGGESTED_CANDIDATE'
});

export const MATCH_WEIGHTS = Object.freeze({
  REFERENCE_MATCH: 50,
  AMOUNT_MATCH: 25,
  CURRENCY_MATCH: 10,
  DATE_PROXIMITY_MAX: 10,
  PAYER_CONSISTENCY: 5
});

export const MATCH_THRESHOLDS = Object.freeze({
  AUTO_MATCH: 95,
  HUMAN_REVIEW: 80,
  SUGGESTION: 50
});

export const EXCEPTION_TYPES = Object.freeze([
  'unmatched_bank_credit',
  'unmatched_bank_debit',
  'unmatched_payment',
  'amount_mismatch',
  'date_out_of_window',
  'duplicate_candidate',
  'bank_fee',
  'interest_credit',
  'reversal_discrepancy',
  'other'
]);

export const EXCEPTION_SEVERITIES = Object.freeze([
  'low',
  'medium',
  'high',
  'critical'
]);

export const EXCEPTION_RESOLUTION_STATUSES = Object.freeze([
  'open',
  'in_progress',
  'resolved',
  'ignored'
]);

export const RECONCILIATION_EVENT_TYPES = Object.freeze({
  STATEMENT_UPLOADED: 'reconciliation.statement_uploaded.v1',
  STATEMENT_PROCESSED: 'reconciliation.statement_processed.v1',
  TRANSACTION_IMPORTED: 'reconciliation.transaction_imported.v1',
  MATCH_SUGGESTED: 'reconciliation.match_suggested.v1',
  MATCH_CONFIRMED: 'reconciliation.match_confirmed.v1',
  MATCH_REVERSED: 'reconciliation.match_reversed.v1',
  EXCEPTION_CREATED: 'reconciliation.exception_created.v1',
  EXCEPTION_RESOLVED: 'reconciliation.exception_resolved.v1',
  SESSION_COMPLETED: 'reconciliation.session_completed.v1',
  SESSION_APPROVED: 'reconciliation.session_approved.v1'
});

export const DEFAULT_CURRENCY = 'INR';
export const DEFAULT_DATE_WINDOW_DAYS = 3;

export const EXCEPTION_STATUSES = Object.freeze({
  OPEN: 'open',
  IN_PROGRESS: 'in_progress',
  RESOLVED: 'resolved',
  IGNORED: 'ignored'
});

export const SESSION_STATUSES = Object.freeze({
  DRAFT: 'draft',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  APPROVED: 'approved',
  REJECTED: 'rejected'
});

export const MATCHING_STATUSES = Object.freeze({
  UNMATCHED: 'unmatched',
  MATCHED: 'matched',
  PARTIALLY_MATCHED: 'partially_matched',
  SUGGESTED: 'suggested',
  CONFIRMED: 'confirmed',
  APPROVED: 'approved',
  REVERSED: 'reversed'
});
