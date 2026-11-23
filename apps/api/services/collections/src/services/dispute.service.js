import { sequelize } from '../config/database.js';
import { DisputeRepository } from '../repositories/dispute.repository.js';
import { CaseRepository } from '../repositories/case.repository.js';
import { SequenceRepository } from '../repositories/sequence.repository.js';
import { OutboxEvent } from '../models/OutboxEvent.js';
import { createDisputeOpenedEvent, createDisputeResolvedEvent } from '../events/collections.events.js';
import { DISPUTE_STATUSES, DISPUTE_TYPES, DISPUTE_OUTCOMES, CASE_STATUSES, COLLECTION_EVENTS } from '../constants/collections.constants.js';

export class DisputeService {
  static async createDispute(organizationId, disputeData, user = {}, correlationId = null) {
    const {
      caseId,
      customerId,
      invoiceId,
      disputeType = DISPUTE_TYPES.INCORRECT_AMOUNT,
      description,
      disputeAmount,
      currency = 'INR'
    } = disputeData;

    const amountNum = parseFloat(disputeAmount);
    if (!amountNum || amountNum <= 0) {
      const err = new Error('Dispute amount must be a positive number');
      err.statusCode = 400;
      err.isOperational = true;
      throw err;
    }

    const c = await CaseRepository.findById(caseId, organizationId);
    if (!c) {
      const err = new Error('Collection case not found');
      err.statusCode = 404;
      err.isOperational = true;
      throw err;
    }

    return sequelize.transaction(async (tx) => {
      const ref = await SequenceRepository.getNextReference(organizationId, 'dispute', { transaction: tx });

      const dispute = await DisputeRepository.createDispute(
        {
          organization_id: organizationId,
          collection_case_id: caseId,
          customer_id: customerId || c.customer_id,
          invoice_id: invoiceId || c.invoice_id,
          dispute_reference: ref,
          dispute_type: disputeType,
          description,
          dispute_amount: disputeAmount,
          currency: currency || c.currency || 'INR',
          dispute_status: DISPUTE_STATUSES.OPEN,
          opened_at: new Date()
        },
        { transaction: tx }
      );

      // Flag case as disputed
      await c.update({ case_status: CASE_STATUSES.DISPUTED }, { transaction: tx });

      await CaseRepository.recordHistory(
        {
          organization_id: organizationId,
          collection_case_id: c.id,
          action: 'dispute_opened',
          new_state: {
            disputeReference: ref,
            disputeType,
            disputeAmount
          },
          reason: `Customer opened billing dispute: ${description}`,
          performed_by: user.id || user.sub,
          performed_by_name: user.name || user.email || 'Agent'
        },
        { transaction: tx }
      );

      const event = createDisputeOpenedEvent(dispute, correlationId);
      await OutboxEvent.create(
        {
          topic: 'vyapaar.events.topic',
          routing_key: COLLECTION_EVENTS.DISPUTE_OPENED,
          payload: event,
          status: 'pending'
        },
        { transaction: tx }
      );

      return dispute;
    });
  }

  static async getDisputeById(id, organizationId) {
    const d = await DisputeRepository.findById(id, organizationId);
    if (!d) {
      const err = new Error('Dispute not found');
      err.statusCode = 404;
      err.isOperational = true;
      throw err;
    }
    return d;
  }

  static async listDisputes(organizationId, filters = {}, pagination = {}) {
    return DisputeRepository.listDisputes(organizationId, filters, pagination);
  }

  static async assignDispute(id, organizationId, assignedTo, assignedToName) {
    const d = await this.getDisputeById(id, organizationId);
    return d.update({
      assigned_to: assignedTo,
      assigned_to_name: assignedToName,
      dispute_status: d.dispute_status === DISPUTE_STATUSES.OPEN ? DISPUTE_STATUSES.UNDER_REVIEW : d.dispute_status
    });
  }

  static async updateStatus(id, organizationId, newStatus) {
    const d = await this.getDisputeById(id, organizationId);
    if (!Object.values(DISPUTE_STATUSES).includes(newStatus)) {
      const err = new Error(`Invalid dispute status: "${newStatus}"`);
      err.statusCode = 400;
      err.isOperational = true;
      throw err;
    }
    return d.update({ dispute_status: newStatus });
  }

  static async resolveDispute(id, organizationId, resolutionData, user = {}, correlationId = null) {
    const { resolutionNotes, resolutionOutcome } = resolutionData;
    const d = await this.getDisputeById(id, organizationId);

    if (d.dispute_status === DISPUTE_STATUSES.RESOLVED || d.dispute_status === DISPUTE_STATUSES.CLOSED) {
      const err = new Error('Dispute is already resolved or closed');
      err.statusCode = 400;
      err.isOperational = true;
      throw err;
    }

    if (!Object.values(DISPUTE_OUTCOMES).includes(resolutionOutcome)) {
      const err = new Error(`Invalid resolution outcome: "${resolutionOutcome}"`);
      err.statusCode = 400;
      err.isOperational = true;
      throw err;
    }

    return sequelize.transaction(async (tx) => {
      await d.update(
        {
          dispute_status: DISPUTE_STATUSES.RESOLVED,
          resolution_notes: resolutionNotes,
          resolution_outcome: resolutionOutcome,
          resolved_at: new Date(),
          resolved_by: user.id || user.sub
        },
        { transaction: tx }
      );

      const event = createDisputeResolvedEvent(d, correlationId);
      await OutboxEvent.create(
        {
          topic: 'vyapaar.events.topic',
          routing_key: COLLECTION_EVENTS.DISPUTE_RESOLVED,
          payload: event,
          status: 'pending'
        },
        { transaction: tx }
      );

      return d;
    });
  }
}
