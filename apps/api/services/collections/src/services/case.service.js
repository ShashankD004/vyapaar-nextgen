import { sequelize } from '../config/database.js';
import { CaseRepository } from '../repositories/case.repository.js';
import { SequenceRepository } from '../repositories/sequence.repository.js';
import { PromiseRepository } from '../repositories/promise.repository.js';
import { DisputeRepository } from '../repositories/dispute.repository.js';
import { PrioritizationEngine } from '../rules/prioritization-engine.js';
import { AgingEngine } from '../rules/aging-engine.js';
import { upstreamClient } from './upstream-client.service.js';
import { OutboxEvent } from '../models/OutboxEvent.js';
import {
  createCaseCreatedEvent,
  createCaseAssignedEvent,
  createCaseEscalatedEvent,
  createCaseClosedEvent
} from '../events/collections.events.js';
import { CASE_STATUSES, CASE_TYPES, PRIORITIES, COLLECTION_EVENTS } from '../constants/collections.constants.js';

export class CaseService {
  static async createCase(organizationId, caseData, user = {}, correlationId = null, token = null) {
    const { customerId, invoiceId, caseType = CASE_TYPES.CUSTOMER_LEVEL, notes } = caseData;

    // Verify Customer ownership
    const customer = await upstreamClient.getCustomer(customerId, organizationId, token);
    if (!customer) {
      const err = new Error('Customer does not exist or does not belong to this organization');
      err.statusCode = 404;
      err.isOperational = true;
      throw err;
    }

    // Check duplicate active case
    const existingActive = await CaseRepository.findActiveCaseForScope(organizationId, customerId, invoiceId);
    if (existingActive) {
      const err = new Error(`An active collection case already exists for this scope (${existingActive.case_reference})`);
      err.statusCode = 409;
      err.isOperational = true;
      throw err;
    }

    // If invoice-level, verify invoice
    let invoice = null;
    let outstandingAmount = '0.00';
    let currency = 'INR';
    let daysOverdue = 0;

    if (invoiceId) {
      invoice = await upstreamClient.getInvoice(invoiceId, organizationId, token);
      if (!invoice) {
        const err = new Error('Invoice does not exist or does not belong to this organization');
        err.statusCode = 404;
        err.isOperational = true;
        throw err;
      }
      if (['paid', 'voided', 'draft'].includes(invoice.status) || parseFloat(invoice.balance_due || '0') <= 0) {
        const err = new Error('Invoice is not eligible for recovery (settled, draft or voided)');
        err.statusCode = 400;
        err.isOperational = true;
        throw err;
      }
      outstandingAmount = invoice.balance_due || '0.00';
      currency = invoice.currency || 'INR';

      const aging = AgingEngine.getAgingBucket(invoice.due_date);
      daysOverdue = aging.daysOverdue;
    }

    // Calculate priority
    const brokenPromisesCount = await PromiseRepository.countBrokenPromisesForCustomer(organizationId, customerId);
    const activeDisputesCount = await DisputeRepository.countActiveDisputesForCustomer(organizationId, customerId);

    const priorityCalc = PrioritizationEngine.calculatePriority({
      daysOverdue,
      outstandingAmount,
      brokenPromisesCount,
      activeDisputesCount
    });

    return sequelize.transaction(async (tx) => {
      const caseRef = await SequenceRepository.getNextReference(organizationId, 'case', { transaction: tx });

      const newCase = await CaseRepository.createCase(
        {
          organization_id: organizationId,
          customer_id: customerId,
          invoice_id: invoiceId || null,
          case_reference: caseRef,
          case_type: caseType,
          case_status: CASE_STATUSES.OPEN,
          priority: priorityCalc.priority,
          priority_score: priorityCalc.score,
          priority_factors: priorityCalc.factors,
          outstanding_amount_snapshot: outstandingAmount,
          currency,
          opened_at: new Date(),
          notes: notes || null
        },
        { transaction: tx }
      );

      await CaseRepository.recordHistory(
        {
          organization_id: organizationId,
          collection_case_id: newCase.id,
          action: 'case_opened',
          new_state: {
            case_reference: caseRef,
            status: CASE_STATUSES.OPEN,
            priority: priorityCalc.priority
          },
          reason: 'Initial collection case opened',
          performed_by: user.id || user.sub,
          performed_by_name: user.name || user.email || 'Agent'
        },
        { transaction: tx }
      );

      const event = createCaseCreatedEvent(newCase, correlationId);
      await OutboxEvent.create(
        {
          topic: 'vyapaar.events.topic',
          routing_key: COLLECTION_EVENTS.CASE_CREATED,
          payload: event,
          status: 'pending'
        },
        { transaction: tx }
      );

      return newCase;
    });
  }

  static async getCaseById(id, organizationId, options = {}) {
    const c = await CaseRepository.findById(id, organizationId, { includeDetails: true, ...options });
    if (!c) {
      const err = new Error('Collection case not found');
      err.statusCode = 404;
      err.isOperational = true;
      throw err;
    }
    return c;
  }

  static async listCases(organizationId, filters = {}, pagination = {}) {
    return CaseRepository.listCases(organizationId, filters, pagination);
  }

  static async assignCollector(id, organizationId, collectorData, user = {}, correlationId = null) {
    const { collectorId, collectorName } = collectorData;
    const c = await this.getCaseById(id, organizationId);

    const prevCollectorId = c.assigned_collector_id;
    const prevStatus = c.case_status;
    const newStatus = c.case_status === CASE_STATUSES.OPEN ? CASE_STATUSES.ASSIGNED : c.case_status;

    return sequelize.transaction(async (tx) => {
      await c.update(
        {
          assigned_collector_id: collectorId,
          assigned_collector_name: collectorName,
          case_status: newStatus
        },
        { transaction: tx }
      );

      await CaseRepository.recordHistory(
        {
          organization_id: organizationId,
          collection_case_id: c.id,
          action: 'collector_assigned',
          previous_state: { collectorId: prevCollectorId, status: prevStatus },
          new_state: { collectorId, collectorName, status: newStatus },
          reason: 'Collector assigned for recovery follow-up',
          performed_by: user.id || user.sub,
          performed_by_name: user.name || user.email || 'Agent'
        },
        { transaction: tx }
      );

      const event = createCaseAssignedEvent(c, prevCollectorId, correlationId);
      await OutboxEvent.create(
        {
          topic: 'vyapaar.events.topic',
          routing_key: COLLECTION_EVENTS.CASE_ASSIGNED,
          payload: event,
          status: 'pending'
        },
        { transaction: tx }
      );

      return c;
    });
  }

  static async updateStatus(id, organizationId, newStatus, reason = null, user = {}) {
    const c = await this.getCaseById(id, organizationId);
    const validStatuses = Object.values(CASE_STATUSES);

    if (!validStatuses.includes(newStatus)) {
      const err = new Error(`Invalid case status: "${newStatus}"`);
      err.statusCode = 400;
      err.isOperational = true;
      throw err;
    }

    if (['resolved', 'closed'].includes(c.case_status) && !['resolved', 'closed'].includes(newStatus)) {
      const err = new Error('Cannot reopen a closed or resolved collection case');
      err.statusCode = 400;
      err.isOperational = true;
      throw err;
    }

    const prevStatus = c.case_status;

    return sequelize.transaction(async (tx) => {
      await c.update(
        {
          case_status: newStatus,
          closed_at: ['resolved', 'closed'].includes(newStatus) ? new Date() : null,
          closed_by: ['resolved', 'closed'].includes(newStatus) ? user.id || user.sub : null,
          closure_reason: ['resolved', 'closed'].includes(newStatus) ? reason : null
        },
        { transaction: tx }
      );

      await CaseRepository.recordHistory(
        {
          organization_id: organizationId,
          collection_case_id: c.id,
          action: 'status_changed',
          previous_state: { status: prevStatus },
          new_state: { status: newStatus },
          reason: reason || 'Status updated by user',
          performed_by: user.id || user.sub,
          performed_by_name: user.name || user.email || 'Agent'
        },
        { transaction: tx }
      );

      return c;
    });
  }

  static async updatePriority(id, organizationId, priorityData, user = {}, correlationId = null) {
    const { priority, reason } = priorityData;
    const c = await this.getCaseById(id, organizationId);

    if (!Object.values(PRIORITIES).includes(priority)) {
      const err = new Error(`Invalid priority: "${priority}"`);
      err.statusCode = 400;
      err.isOperational = true;
      throw err;
    }

    const prevPriority = c.priority;

    return sequelize.transaction(async (tx) => {
      await c.update({ priority }, { transaction: tx });

      await CaseRepository.recordHistory(
        {
          organization_id: organizationId,
          collection_case_id: c.id,
          action: 'priority_changed',
          previous_state: { priority: prevPriority },
          new_state: { priority },
          reason: reason || 'Manual priority adjustment',
          performed_by: user.id || user.sub,
          performed_by_name: user.name || user.email || 'Agent'
        },
        { transaction: tx }
      );

      if (priority === PRIORITIES.CRITICAL || priority === PRIORITIES.HIGH) {
        const event = createCaseEscalatedEvent(c, reason, correlationId);
        await OutboxEvent.create(
          {
            topic: 'vyapaar.events.topic',
            routing_key: COLLECTION_EVENTS.CASE_ESCALATED,
            payload: event,
            status: 'pending'
          },
          { transaction: tx }
        );
      }

      return c;
    });
  }

  static async closeCase(id, organizationId, closeData, user = {}, correlationId = null) {
    const { reason = 'Case resolved' } = closeData;
    const c = await this.getCaseById(id, organizationId);

    if (['resolved', 'closed'].includes(c.case_status)) {
      const err = new Error('Case is already closed or resolved');
      err.statusCode = 400;
      err.isOperational = true;
      throw err;
    }

    const prevStatus = c.case_status;

    return sequelize.transaction(async (tx) => {
      await c.update(
        {
          case_status: CASE_STATUSES.CLOSED,
          closed_at: new Date(),
          closed_by: user.id || user.sub,
          closure_reason: reason
        },
        { transaction: tx }
      );

      await CaseRepository.recordHistory(
        {
          organization_id: organizationId,
          collection_case_id: c.id,
          action: 'case_closed',
          previous_state: { status: prevStatus },
          new_state: { status: CASE_STATUSES.CLOSED },
          reason,
          performed_by: user.id || user.sub,
          performed_by_name: user.name || user.email || 'Agent'
        },
        { transaction: tx }
      );

      const event = createCaseClosedEvent(c, correlationId);
      await OutboxEvent.create(
        {
          topic: 'vyapaar.events.topic',
          routing_key: COLLECTION_EVENTS.CASE_CLOSED,
          payload: event,
          status: 'pending'
        },
        { transaction: tx }
      );

      return c;
    });
  }
}
