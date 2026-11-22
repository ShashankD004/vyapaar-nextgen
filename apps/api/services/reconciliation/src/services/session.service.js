import { SessionRepository } from '../repositories/session.repository.js';
import { BankAccountRepository } from '../repositories/bank-account.repository.js';
import { SequenceRepository } from '../repositories/sequence.repository.js';
import { BankTransaction, ReconciliationMatch, ReconciliationException, OutboxEvent, ReconciliationActivity } from '../models/index.js';
import { createSessionCompletedEvent, createSessionApprovedEvent } from '../events/reconciliation.events.js';
import { sequelize } from '../config/database.js';

export class SessionService {
  static async createSession(organizationId, user, data) {
    const { bank_account_id, statement_id, period_start, period_end, correlation_id } = data;

    if (!bank_account_id) {
      const err = new Error('bank_account_id is required');
      err.statusCode = 400;
      throw err;
    }

    const bankAccount = await BankAccountRepository.findById(bank_account_id, organizationId);
    if (!bankAccount) {
      const err = new Error('Bank account not found');
      err.statusCode = 404;
      throw err;
    }

    return sequelize.transaction(async (t) => {
      const sessionRef = await SequenceRepository.nextSequence(organizationId, 'REC', t);

      const session = await SessionRepository.create(
        {
          organization_id: organizationId,
          bank_account_id,
          statement_id: statement_id || null,
          session_reference: sessionRef,
          period_start: period_start || null,
          period_end: period_end || null,
          currency: bankAccount.account_currency,
          reconciliation_status: 'draft',
          started_at: new Date(),
          created_by: user.id || user.sub
        },
        t
      );

      await ReconciliationActivity.create(
        {
          organization_id: organizationId,
          session_id: session.id,
          activity_type: 'RECONCILIATION_SESSION_STARTED',
          title: 'Reconciliation Session Initialized',
          description: `Session ${session.session_reference} created for account ${bankAccount.account_name}`,
          actor_id: user.id || user.sub,
          correlation_id
        },
        { transaction: t }
      );

      return session;
    });
  }

  static async getSession(id, organizationId) {
    const session = await SessionRepository.findById(id, organizationId);
    if (!session) {
      const err = new Error('Reconciliation session not found');
      err.statusCode = 404;
      throw err;
    }
    return session;
  }

  static async listSessions(organizationId, filters = {}, pagination = {}) {
    return SessionRepository.list(organizationId, filters, pagination);
  }

  static async completeSession(id, organizationId, user, correlation_id) {
    const session = await this.getSession(id, organizationId);

    if (session.reconciliation_status === 'completed' || session.reconciliation_status === 'approved') {
      return session;
    }

    // Compute live stats for the session
    const matchesCount = await ReconciliationMatch.count({
      where: {
        reconciliation_session_id: session.id,
        organization_id: organizationId,
        match_status: ['suggested', 'confirmed', 'approved']
      }
    });

    const exceptionsCount = await ReconciliationException.count({
      where: {
        reconciliation_session_id: session.id,
        organization_id: organizationId,
        resolution_status: 'open'
      }
    });

    return sequelize.transaction(async (t) => {
      session.reconciliation_status = 'completed';
      session.matched_transactions = matchesCount;
      session.discrepancy_count = exceptionsCount;
      session.completed_by = user.id || user.sub;
      session.completed_at = new Date();
      await session.save({ transaction: t });

      await ReconciliationActivity.create(
        {
          organization_id: organizationId,
          session_id: session.id,
          activity_type: 'RECONCILIATION_SESSION_COMPLETED',
          title: 'Reconciliation Session Completed',
          description: `Session ${session.session_reference} marked as completed for review. ${matchesCount} matches, ${exceptionsCount} open exceptions.`,
          actor_id: user.id || user.sub,
          correlation_id
        },
        { transaction: t }
      );

      const event = createSessionCompletedEvent(session, correlation_id);
      await OutboxEvent.create(
        {
          event_type: event.type,
          aggregate_type: 'reconciliation_session',
          aggregate_id: session.id,
          payload: event,
          status: 'pending'
        },
        { transaction: t }
      );

      return session;
    });
  }

  static async approveSession(id, organizationId, user, notes = '', correlation_id) {
    const session = await this.getSession(id, organizationId);

    if (session.reconciliation_status === 'approved') {
      return session;
    }

    // Check separation of duties: creator or completer cannot approve their own session
    const userId = user.id || user.sub;
    if (session.created_by === userId || session.completed_by === userId) {
      const err = new Error('Separation of duties violation: creator or completer cannot approve their own reconciliation session');
      err.statusCode = 400;
      err.isOperational = true;
      throw err;
    }

    // Check unresolved critical exceptions
    const criticalExceptions = await ReconciliationException.count({
      where: {
        reconciliation_session_id: session.id,
        organization_id: organizationId,
        severity: 'critical',
        resolution_status: 'open'
      }
    });

    if (criticalExceptions > 0) {
      const err = new Error(
        `Cannot approve session: ${criticalExceptions} unresolved critical exception(s) exist. Resolve them prior to approval.`
      );
      err.statusCode = 422;
      throw err;
    }

    return sequelize.transaction(async (t) => {
      session.reconciliation_status = 'approved';
      session.approved_by = userId;
      session.approved_at = new Date();
      session.approval_notes = notes || null;
      await session.save({ transaction: t });

      // Mark all confirmed matches as approved
      await ReconciliationMatch.update(
        {
          match_status: 'approved',
          approved_by: userId,
          approved_at: new Date()
        },
        {
          where: {
            reconciliation_session_id: session.id,
            organization_id: organizationId,
            match_status: 'confirmed'
          },
          transaction: t
        }
      );

      await ReconciliationActivity.create(
        {
          organization_id: organizationId,
          session_id: session.id,
          activity_type: 'RECONCILIATION_SESSION_APPROVED',
          title: 'Reconciliation Session Formally Approved',
          description: `Session ${session.session_reference} approved by user ${userId}.`,
          actor_id: userId,
          correlation_id
        },
        { transaction: t }
      );

      const event = createSessionApprovedEvent(session, correlation_id);
      await OutboxEvent.create(
        {
          event_type: event.type,
          aggregate_type: 'reconciliation_session',
          aggregate_id: session.id,
          payload: event,
          status: 'pending'
        },
        { transaction: t }
      );

      return session;
    });
  }
}
