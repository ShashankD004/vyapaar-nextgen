export const INVOICE_EVENT_TYPES = Object.freeze({
  INVOICE_CREATED: 'vyapaar.invoice.created',
  INVOICE_ISSUED: 'vyapaar.invoice.issued',
  INVOICE_UPDATED: 'vyapaar.invoice.updated',
  INVOICE_VOIDED: 'vyapaar.invoice.voided',
  INVOICE_DRAFT_DELETED: 'vyapaar.invoice.draft_deleted'
});

export const INVOICE_ROUTING_KEYS = Object.freeze({
  [INVOICE_EVENT_TYPES.INVOICE_CREATED]: 'invoice.created.v1',
  [INVOICE_EVENT_TYPES.INVOICE_ISSUED]: 'invoice.issued.v1',
  [INVOICE_EVENT_TYPES.INVOICE_UPDATED]: 'invoice.updated.v1',
  [INVOICE_EVENT_TYPES.INVOICE_VOIDED]: 'invoice.voided.v1',
  [INVOICE_EVENT_TYPES.INVOICE_DRAFT_DELETED]: 'invoice.draft_deleted.v1'
});
