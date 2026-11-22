import { ExceptionRepository } from '../repositories/exception.repository.js';
import { ReconciliationActivity, OutboxEvent } from '../models/index.js';
import { createExceptionCreatedEvent } from '../events/reconciliation.events.js';
import { sequelize } from '../config/database.js';

export class ExceptionService {
  static async listExceptions(organizationId, filters = {}, pagination = {}) {
    return ExceptionRepository.list(organizationId, filters, pagination);
  }

  static async getException(id, organizationId) {
    const exc = await ExceptionRepository.findById(id, organizationId);
    if (!exc) {
      const err = new Error('Reconciliation exception not found');
      err.statusCode = 404;
      throw err;
    }
    return exc;
  }

  static async createException(organizationId, user, data, correlation_id) {
    const {
      session_id,
      bank_transaction_id,
      payment_id,
      exception_type,
      severity = 'medium',
      description,
      discrepancy_amount,
      currency = 'INR'
    } = data;

    if (!exception_type || !description) {
      const err = new Error('exception_type and description are required');
      err.statusCode = 400;
      throw err;
    }

    return sequelize.transaction(async (t) => {
      const exception = await ExceptionRepository.create(
        {
          organization_id: organizationId,
          reconciliation_session_id: session_id || null,
          bank_transaction_id: bank_transaction_id || null,
          payment_id: payment_id || null,
          exception_type,
          severity,
          description,
          discrepancy_amount: discrepancy_amount || null,
          currency,
          resolution_status: 'open'
        },
        t
      );

      await ReconciliationActivity.create(
        {
          organization_id: organizationId,
          session_id,
          bank_transaction_id,
          activity_type: 'RECONCILIATION_EXCEPTION_LOGGED',
          title: `Exception Logged: ${exception_type}`,
          description,
          actor_id: user.id || user.sub,
          correlation_id
        },
        { transaction: t }
      );

      const event = createExceptionCreatedEvent(exception, correlation_id);
      await OutboxEvent.create(
        {
          event_type: event.type,
          aggregate_type: 'reconciliation_exception',
          aggregate_id: exception.id,
          payload: event,
          status: 'pending'
        },
        { transaction: t }
      );

      return exception;
    });
  }

  static async assignException(id, organizationId, user, assignedTo, correlation_id) {
    const exc = await this.getException(id, organizationId);

    return sequelize.transaction(async (t) => {
      exc.assigned_to = assignedTo;
      exc.resolution_status = 'in_progress';
      await exc.save({ transaction: t });

      await ReconciliationActivity.create(
        {
          organization_id: organizationId,
          session_id: exc.reconciliation_session_id,
          activity_type: 'EXCEPTION_ASSIGNED',
          title: 'Exception Assigned',
          description: `Exception ${exc.id} assigned to ${assignedTo}`,
          actor_id: user.id || user.sub,
          correlation_id
        },
        { transaction: t }
      );

      return exc;
    });
  }

  static async resolveException(id, organizationId, user, resolutionNotes, correlation_id) {
    if (!resolutionNotes) {
      const err = new Error('resolutionNotes is required to resolve an exception');
      err.statusCode = 400;
      throw err;
    }

    const exc = await this.getException(id, organizationId);

    return sequelize.transaction(async (t) => {
      exc.resolution_status = 'resolved';
      exc.resolution_notes = resolutionNotes;
      exc.resolved_by = user.id || user.sub;
      exc.resolved_at = new Date();
      await exc.save({ transaction: t });

      await ReconciliationActivity.create(
        {
          organization_id: organizationId,
          session_id: exc.reconciliation_session_id,
          activity_type: 'EXCEPTION_RESOLVED',
          title: 'Exception Resolved',
          description: `Exception ${exc.id} resolved: ${resolutionNotes}`,
          actor_id: user.id || user.sub,
          correlation_id
        },
        { transaction: t }
      );

      return exc;
    });
  }
}
