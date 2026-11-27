export const CREDIT_NOTE_EVENT_TYPES = Object.freeze({
  CREATED: 'vyapaar.credit_note.created',
  SUBMITTED: 'vyapaar.credit_note.submitted',
  APPROVED: 'vyapaar.credit_note.approved',
  REJECTED: 'vyapaar.credit_note.rejected',
  ISSUED: 'vyapaar.credit_note.issued',
  APPLIED: 'vyapaar.credit_note.applied',
  VOIDED: 'vyapaar.credit_note.voided'
});

export const CREDIT_NOTE_ROUTING_KEYS = Object.freeze({
  [CREDIT_NOTE_EVENT_TYPES.CREATED]: 'credit_note.created.v1',
  [CREDIT_NOTE_EVENT_TYPES.SUBMITTED]: 'credit_note.submitted.v1',
  [CREDIT_NOTE_EVENT_TYPES.APPROVED]: 'credit_note.approved.v1',
  [CREDIT_NOTE_EVENT_TYPES.REJECTED]: 'credit_note.rejected.v1',
  [CREDIT_NOTE_EVENT_TYPES.ISSUED]: 'credit_note.issued.v1',
  [CREDIT_NOTE_EVENT_TYPES.APPLIED]: 'credit_note.applied.v1',
  [CREDIT_NOTE_EVENT_TYPES.VOIDED]: 'credit_note.voided.v1'
});
