export const PAYMENT_METHODS = Object.freeze({
  BANK_TRANSFER: 'bank_transfer',
  UPI: 'upi',
  CHEQUE: 'cheque',
  CASH: 'cash',
  CARD: 'card',
  OTHER: 'other'
});

export const PAYMENT_STATUSES = Object.freeze({
  UNALLOCATED: 'unallocated',
  PARTIALLY_ALLOCATED: 'partially_allocated',
  FULLY_ALLOCATED: 'fully_allocated',
  REVERSED: 'reversed'
});

export const ALLOCATION_STATUSES = Object.freeze({
  ACTIVE: 'active',
  REVERSED: 'reversed'
});

export const REVERSAL_STATUSES = Object.freeze({
  COMPLETED: 'completed'
});

export const REFUND_STATUSES = Object.freeze({
  COMPLETED: 'completed'
});

export const PAYMENT_ACTIVITY_TYPES = Object.freeze({
  PAYMENT_CREATED: 'payment_created',
  PAYMENT_ALLOCATED: 'payment_allocated',
  ALLOCATION_REVERSED: 'allocation_reversed',
  PAYMENT_REVERSED: 'payment_reversed',
  REFUND_RECORDED: 'refund_recorded',
  RECEIPT_DOWNLOADED: 'receipt_downloaded'
});

export const DEFAULT_CURRENCY = 'INR';

export const SUPPORTED_PAYMENT_METHODS = Object.values(PAYMENT_METHODS);
export const SUPPORTED_PAYMENT_STATUSES = Object.values(PAYMENT_STATUSES);
