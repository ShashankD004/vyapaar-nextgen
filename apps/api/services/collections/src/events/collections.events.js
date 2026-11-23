import { createEventEnvelope } from '@vyapaar/shared';
import { COLLECTION_EVENTS } from '../constants/collections.constants.js';

export function createCaseCreatedEvent(c, correlationId) {
  return createEventEnvelope({
    type: COLLECTION_EVENTS.CASE_CREATED,
    source: '/services/collections-service',
    correlationId,
    data: {
      caseId: c.id,
      organizationId: c.organization_id,
      customerId: c.customer_id,
      invoiceId: c.invoice_id,
      caseReference: c.case_reference,
      caseType: c.case_type,
      priority: c.priority,
      priorityScore: c.priority_score,
      outstandingAmount: c.outstanding_amount_snapshot,
      currency: c.currency,
      openedAt: c.opened_at
    }
  });
}

export function createCaseAssignedEvent(c, previousCollectorId, correlationId) {
  return createEventEnvelope({
    type: COLLECTION_EVENTS.CASE_ASSIGNED,
    source: '/services/collections-service',
    correlationId,
    data: {
      caseId: c.id,
      organizationId: c.organization_id,
      caseReference: c.case_reference,
      assignedCollectorId: c.assigned_collector_id,
      assignedCollectorName: c.assigned_collector_name,
      previousCollectorId
    }
  });
}

export function createCaseEscalatedEvent(c, reason, correlationId) {
  return createEventEnvelope({
    type: COLLECTION_EVENTS.CASE_ESCALATED,
    source: '/services/collections-service',
    correlationId,
    data: {
      caseId: c.id,
      organizationId: c.organization_id,
      caseReference: c.case_reference,
      priority: c.priority,
      reason
    }
  });
}

export function createTaskCreatedEvent(task, correlationId) {
  return createEventEnvelope({
    type: COLLECTION_EVENTS.TASK_CREATED,
    source: '/services/collections-service',
    correlationId,
    data: {
      taskId: task.id,
      organizationId: task.organization_id,
      caseId: task.collection_case_id,
      customerId: task.customer_id,
      taskType: task.task_type,
      taskTitle: task.task_title,
      priority: task.priority,
      dueAt: task.due_at
    }
  });
}

export function createTaskCompletedEvent(task, correlationId) {
  return createEventEnvelope({
    type: COLLECTION_EVENTS.TASK_COMPLETED,
    source: '/services/collections-service',
    correlationId,
    data: {
      taskId: task.id,
      organizationId: task.organization_id,
      caseId: task.collection_case_id,
      completedBy: task.completed_by,
      completedAt: task.completed_at
    }
  });
}

export function createPromiseReceivedEvent(promise, correlationId) {
  return createEventEnvelope({
    type: COLLECTION_EVENTS.PROMISE_RECEIVED,
    source: '/services/collections-service',
    correlationId,
    data: {
      promiseId: promise.id,
      organizationId: promise.organization_id,
      caseId: promise.collection_case_id,
      customerId: promise.customer_id,
      invoiceId: promise.invoice_id,
      promisedAmount: promise.promised_amount,
      currency: promise.currency,
      promisedPaymentDate: promise.promised_payment_date
    }
  });
}

export function createPromiseFulfilledEvent(promise, correlationId) {
  return createEventEnvelope({
    type: COLLECTION_EVENTS.PROMISE_FULFILLED,
    source: '/services/collections-service',
    correlationId,
    data: {
      promiseId: promise.id,
      organizationId: promise.organization_id,
      caseId: promise.collection_case_id,
      fulfilledAmount: promise.fulfilled_amount,
      promisedAmount: promise.promised_amount,
      currency: promise.currency
    }
  });
}

export function createPromiseBrokenEvent(promise, correlationId) {
  return createEventEnvelope({
    type: COLLECTION_EVENTS.PROMISE_BROKEN,
    source: '/services/collections-service',
    correlationId,
    data: {
      promiseId: promise.id,
      organizationId: promise.organization_id,
      caseId: promise.collection_case_id,
      promisedAmount: promise.promised_amount,
      promisedPaymentDate: promise.promised_payment_date,
      currency: promise.currency
    }
  });
}

export function createDisputeOpenedEvent(dispute, correlationId) {
  return createEventEnvelope({
    type: COLLECTION_EVENTS.DISPUTE_OPENED,
    source: '/services/collections-service',
    correlationId,
    data: {
      disputeId: dispute.id,
      organizationId: dispute.organization_id,
      caseId: dispute.collection_case_id,
      customerId: dispute.customer_id,
      invoiceId: dispute.invoice_id,
      disputeReference: dispute.dispute_reference,
      disputeType: dispute.dispute_type,
      disputeAmount: dispute.dispute_amount,
      currency: dispute.currency
    }
  });
}

export function createDisputeResolvedEvent(dispute, correlationId) {
  return createEventEnvelope({
    type: COLLECTION_EVENTS.DISPUTE_RESOLVED,
    source: '/services/collections-service',
    correlationId,
    data: {
      disputeId: dispute.id,
      organizationId: dispute.organization_id,
      caseId: dispute.collection_case_id,
      disputeReference: dispute.dispute_reference,
      resolutionOutcome: dispute.resolution_outcome,
      resolvedBy: dispute.resolved_by,
      resolvedAt: dispute.resolved_at
    }
  });
}

export function createCaseClosedEvent(c, correlationId) {
  return createEventEnvelope({
    type: COLLECTION_EVENTS.CASE_CLOSED,
    source: '/services/collections-service',
    correlationId,
    data: {
      caseId: c.id,
      organizationId: c.organization_id,
      caseReference: c.case_reference,
      closedBy: c.closed_by,
      closedAt: c.closed_at,
      closureReason: c.closure_reason
    }
  });
}
