export const CASE_TYPES = Object.freeze({
  INVOICE_LEVEL: 'invoice_level',
  CUSTOMER_LEVEL: 'customer_level'
});

export const CASE_STATUSES = Object.freeze({
  OPEN: 'open',
  ASSIGNED: 'assigned',
  IN_PROGRESS: 'in_progress',
  AWAITING_CUSTOMER: 'awaiting_customer',
  PROMISE_RECEIVED: 'promise_received',
  DISPUTED: 'disputed',
  ESCALATED: 'escalated',
  RESOLVED: 'resolved',
  CLOSED: 'closed'
});

export const PRIORITIES = Object.freeze({
  CRITICAL: 'critical',
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low'
});

export const TASK_TYPES = Object.freeze({
  CUSTOMER_FOLLOW_UP: 'customer_follow_up',
  PAYMENT_REMINDER: 'payment_reminder',
  PAYMENT_CONFIRMATION: 'payment_confirmation',
  DISPUTE_FOLLOW_UP: 'dispute_follow_up',
  PROMISE_FOLLOW_UP: 'promise_follow_up',
  ESCALATION: 'escalation',
  INTERNAL_REVIEW: 'internal_review',
  OTHER: 'other'
});

export const TASK_STATUSES = Object.freeze({
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  OVERDUE: 'overdue'
});

export const ACTIVITY_TYPES = Object.freeze({
  PHONE_CALL: 'phone_call',
  EMAIL_FOLLOW_UP: 'email_follow_up',
  MEETING: 'meeting',
  REMINDER: 'reminder',
  PAYMENT_UPDATE: 'payment_update',
  PROMISE_RECEIVED: 'promise_received',
  DISPUTE_REPORTED: 'dispute_reported',
  INTERNAL_NOTE: 'internal_note',
  ESCALATION: 'escalation',
  OTHER: 'other'
});

export const ACTIVITY_CHANNELS = Object.freeze({
  PHONE: 'phone',
  EMAIL: 'email',
  IN_PERSON: 'in_person',
  WHATSAPP: 'whatsapp',
  SYSTEM: 'system',
  OTHER: 'other'
});

export const PROMISE_STATUSES = Object.freeze({
  PENDING: 'pending',
  FULFILLED: 'fulfilled',
  PARTIALLY_FULFILLED: 'partially_fulfilled',
  BROKEN: 'broken',
  CANCELLED: 'cancelled'
});

export const PROMISE_SOURCES = Object.freeze({
  PHONE_CALL: 'phone_call',
  EMAIL: 'email',
  PORTAL: 'portal',
  MEETING: 'meeting',
  WRITTEN_NOTICE: 'written_notice',
  OTHER: 'other'
});

export const DISPUTE_TYPES = Object.freeze({
  INCORRECT_AMOUNT: 'incorrect_amount',
  INCORRECT_TAX: 'incorrect_tax',
  DUPLICATE_INVOICE: 'duplicate_invoice',
  GOODS_NOT_RECEIVED: 'goods_not_received',
  SERVICES_NOT_DELIVERED: 'services_not_delivered',
  PAYMENT_ALREADY_MADE: 'payment_already_made',
  CREDIT_NOTE_PENDING: 'credit_note_pending',
  PRICING_DISAGREEMENT: 'pricing_disagreement',
  OTHER: 'other'
});

export const DISPUTE_STATUSES = Object.freeze({
  OPEN: 'open',
  UNDER_REVIEW: 'under_review',
  AWAITING_CUSTOMER: 'awaiting_customer',
  AWAITING_INTERNAL_TEAM: 'awaiting_internal_team',
  RESOLVED: 'resolved',
  REJECTED: 'rejected',
  CLOSED: 'closed'
});

export const DISPUTE_OUTCOMES = Object.freeze({
  UPHELD: 'upheld',
  DENIED: 'denied',
  PARTIALLY_UPHELD: 'partially_upheld',
  WITHDRAWN: 'withdrawn'
});

export const RULE_TYPES = Object.freeze({
  OVERDUE_DAYS_TASK: 'overdue_days_task',
  OVERDUE_PRIORITY_ESCALATION: 'overdue_priority_escalation',
  PROMISE_DUE_REMINDER: 'promise_due_reminder',
  BROKEN_PROMISE_ESCALATION: 'broken_promise_escalation',
  DISPUTE_ROUTING: 'dispute_routing',
  SETTLED_CASE_CLOSURE: 'settled_case_closure'
});

export const AGING_BUCKETS = Object.freeze({
  NOT_YET_DUE: 'not_yet_due',
  DAYS_1_30: '1_30',
  DAYS_31_60: '31_60',
  DAYS_61_90: '61_90',
  DAYS_91_120: '91_120',
  OVER_120: 'over_120'
});

export const COLLECTION_EVENTS = Object.freeze({
  CASE_CREATED: 'vyapaar.collection.case_created',
  CASE_ASSIGNED: 'vyapaar.collection.case_assigned',
  CASE_ESCALATED: 'vyapaar.collection.case_escalated',
  TASK_CREATED: 'vyapaar.collection.task_created',
  TASK_COMPLETED: 'vyapaar.collection.task_completed',
  PROMISE_RECEIVED: 'vyapaar.collection.promise_received',
  PROMISE_FULFILLED: 'vyapaar.collection.promise_fulfilled',
  PROMISE_BROKEN: 'vyapaar.collection.promise_broken',
  DISPUTE_OPENED: 'vyapaar.collection.dispute_opened',
  DISPUTE_RESOLVED: 'vyapaar.collection.dispute_resolved',
  CASE_CLOSED: 'vyapaar.collection.case_closed'
});

export const DEFAULT_CURRENCY = 'INR';
