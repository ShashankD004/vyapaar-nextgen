import crypto from 'node:crypto';

export function createCloudEvent({
  type,
  source = '/services/payments',
  data,
  organizationId,
  aggregateId,
  aggregateType = 'payment'
}) {
  return {
    specversion: '1.0',
    id: crypto.randomUUID(),
    type,
    source,
    subject: aggregateId,
    time: new Date().toISOString(),
    datacontenttype: 'application/json',
    data: {
      ...data,
      organization_id: organizationId,
      aggregate_id: aggregateId,
      aggregate_type: aggregateType
    }
  };
}

export const PAYMENT_EVENT_TYPES = Object.freeze({
  PAYMENT_CREATED: 'payment.created.v1',
  PAYMENT_RECORDED: 'payment.recorded.v1',
  PAYMENT_ALLOCATED: 'payment.allocated.v1',
  PAYMENT_ALLOCATION_REVERSED: 'payment.allocation_reversed.v1',
  PAYMENT_REVERSED: 'payment.reversed.v1',
  PAYMENT_REFUND_RECORDED: 'payment.refund_recorded.v1'
});
