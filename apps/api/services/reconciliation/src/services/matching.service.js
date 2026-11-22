import { TransactionRepository } from '../repositories/transaction.repository.js';
import { MatchingRepository } from '../repositories/matching.repository.js';
import { upstreamClientService } from './upstream-client.service.js';
import { MatchingEngine } from '../matching/matching-engine.js';
import { OutboxEvent, ReconciliationActivity, ReconciliationException, BankTransaction } from '../models/index.js';
import {
  createMatchConfirmedEvent,
  createMatchReversedEvent,
  createExceptionCreatedEvent
} from '../events/reconciliation.events.js';
import { sequelize } from '../config/database.js';
import { MATCH_RULES } from '../constants/reconciliation.constants.js';

export class MatchingService {
  static async getCandidatesForTransaction(transactionId, organizationId, token = null) {
    const tx = await TransactionRepository.findById(transactionId, organizationId);
    if (!tx) {
      const err = new Error('Bank transaction not found');
      err.statusCode = 404;
      throw err;
    }

    const payments = await upstreamClientService.listPayments(
      organizationId,
      { currency: tx.currency },
      token
    );

    return MatchingEngine.evaluateTransaction(tx, payments, { minScore: 40 });
  }

  static async createManualMatch(organizationId, user, data, token = null) {
    const {
      bank_transaction_id,
      payment_id,
      session_id,
      match_reason = 'Manual match confirmed by user',
      correlation_id
    } = data;

    if (!bank_transaction_id || !payment_id) {
      const err = new Error('bank_transaction_id and payment_id are required');
      err.statusCode = 400;
      throw err;
    }

    const tx = await TransactionRepository.findById(bank_transaction_id, organizationId);
    if (!tx) {
      const err = new Error('Bank transaction not found');
      err.statusCode = 404;
      throw err;
    }

    if (tx.matching_status === 'matched') {
      const err = new Error('Bank transaction is already matched');
      err.statusCode = 409;
      throw err;
    }

    const payment = await upstreamClientService.getPayment(payment_id, organizationId, token);
    if (!payment) {
      const err = new Error('Payment not found');
      err.statusCode = 404;
      throw err;
    }

    if (payment.currency !== tx.currency) {
      const err = new Error(
        `Currency mismatch: Cannot match bank transaction (${tx.currency}) with payment (${payment.currency})`
      );
      err.statusCode = 422;
      throw err;
    }

    return sequelize.transaction(async (t) => {
      const match = await MatchingRepository.create(
        {
          organization_id: organizationId,
          reconciliation_session_id: session_id || null,
          bank_transaction_id: tx.id,
          payment_id: payment.id,
          payment_reference_snapshot: payment.payment_reference,
          match_type: 'manual',
          matched_amount: tx.amount,
          currency: tx.currency,
          confidence_score: 100,
          rule_applied: MATCH_RULES.MANUAL_USER_MATCH,
          match_reason,
          scoringBreakdown: { manual: 100 },
          match_status: 'confirmed',
          matched_by: user.id || user.sub,
          matched_at: new Date()
        },
        t
      );

      await TransactionRepository.updateStatus(tx.id, organizationId, 'matched', t);

      // Audit Activity
      await ReconciliationActivity.create(
        {
          organization_id: organizationId,
          session_id,
          bank_transaction_id: tx.id,
          match_id: match.id,
          activity_type: 'MANUAL_MATCH_CREATED',
          title: 'Manual Reconciliation Match Created',
          description: `Bank transaction matched with payment ${payment.payment_reference} for amount ${tx.amount} ${tx.currency}`,
          actor_id: user.id || user.sub,
          correlation_id
        },
        { transaction: t }
      );

      // Outbox Event
      const event = createMatchConfirmedEvent(match, correlation_id);
      await OutboxEvent.create(
        {
          event_type: event.type,
          aggregate_type: 'reconciliation_match',
          aggregate_id: match.id,
          payload: event,
          status: 'pending'
        },
        { transaction: t }
      );

      return match;
    });
  }

  static async runAutomaticMatching(organizationId, user, options = {}, token = null) {
    const {
      statement_id,
      bank_account_id,
      session_id,
      auto_confirm = true,
      correlation_id
    } = options;

    let transactions = [];
    if (statement_id) {
      const res = await TransactionRepository.listByStatement(statement_id, organizationId, {
        matchingStatus: 'unmatched'
      });
      transactions = res.transactions;
    } else {
      transactions = await TransactionRepository.listUnmatched(organizationId, bank_account_id);
    }

    if (transactions.length === 0) {
      return {
        totalEvaluated: 0,
        autoMatchesCount: 0,
        reviewRequiredCount: 0,
        unmatchedCount: 0,
        autoMatches: [],
        reviewRequired: []
      };
    }

    const payments = await upstreamClientService.listPayments(organizationId, {}, token);

    const batchResult = MatchingEngine.runBatchMatching(transactions, payments, {
      autoConfirm: auto_confirm
    });

    const confirmedMatches = [];

    await sequelize.transaction(async (t) => {
      for (const item of batchResult.autoMatches) {
        const match = await MatchingRepository.create(
          {
            organization_id: organizationId,
            reconciliation_session_id: session_id || null,
            bank_transaction_id: item.bankTransaction.id,
            payment_id: item.payment.id,
            payment_reference_snapshot: item.payment.payment_reference,
            match_type: 'auto',
            matched_amount: item.bankTransaction.amount,
            currency: item.bankTransaction.currency,
            confidence_score: item.confidenceScore,
            rule_applied: item.ruleApplied,
            match_reason: item.matchReason,
            scoring_breakdown: item.scoringBreakdown,
            match_status: item.matchStatus,
            matched_by: user.id || user.sub,
            matched_at: new Date()
          },
          t
        );

        await TransactionRepository.updateStatus(
          item.bankTransaction.id,
          organizationId,
          item.matchStatus === 'confirmed' ? 'matched' : 'partially_matched',
          t
        );

        confirmedMatches.push(match);

        const event = createMatchConfirmedEvent(match, correlation_id);
        await OutboxEvent.create(
          {
            event_type: event.type,
            aggregate_type: 'reconciliation_match',
            aggregate_id: match.id,
            payload: event,
            status: 'pending'
          },
          { transaction: t }
        );
      }

      // Record Activity
      await ReconciliationActivity.create(
        {
          organization_id: organizationId,
          session_id,
          activity_type: 'AUTOMATIC_MATCHING_EXECUTED',
          title: 'Automatic Matching Batch Completed',
          description: `Evaluated ${transactions.length} transactions: ${confirmedMatches.length} auto-matched, ${batchResult.reviewRequired.length} requiring review.`,
          actor_id: user.id || user.sub,
          correlation_id
        },
        { transaction: t }
      );
    });

    return {
      totalEvaluated: transactions.length,
      autoMatchesCount: confirmedMatches.length,
      reviewRequiredCount: batchResult.reviewRequired.length,
      unmatchedCount: batchResult.unmatchedTransactions.length,
      autoMatches: confirmedMatches,
      reviewRequired: batchResult.reviewRequired
    };
  }

  static async approveMatch(matchId, organizationId, user, correlation_id) {
    const match = await MatchingRepository.findById(matchId, organizationId);
    if (!match) {
      const err = new Error('Match not found');
      err.statusCode = 404;
      throw err;
    }

    if (match.match_status === 'approved') {
      return match;
    }

    return sequelize.transaction(async (t) => {
      match.match_status = 'approved';
      match.approved_by = user.id || user.sub;
      match.approved_at = new Date();
      await match.save({ transaction: t });

      await TransactionRepository.updateStatus(match.bank_transaction_id, organizationId, 'matched', t);

      await ReconciliationActivity.create(
        {
          organization_id: organizationId,
          session_id: match.reconciliation_session_id,
          match_id: match.id,
          activity_type: 'MATCH_APPROVED',
          title: 'Reconciliation Match Approved',
          description: `Match ${match.id} formally approved by reviewer`,
          actor_id: user.id || user.sub,
          correlation_id
        },
        { transaction: t }
      );

      return match;
    });
  }

  static async reverseMatch(matchId, organizationId, user, reason, correlation_id) {
    if (!reason) {
      const err = new Error('Reversal reason is required');
      err.statusCode = 400;
      throw err;
    }

    const match = await MatchingRepository.findById(matchId, organizationId);
    if (!match) {
      const err = new Error('Match not found');
      err.statusCode = 404;
      throw err;
    }

    if (match.match_status === 'reversed') {
      const err = new Error('Match is already reversed');
      err.statusCode = 409;
      throw err;
    }

    return sequelize.transaction(async (t) => {
      match.match_status = 'reversed';
      match.reversal_reason = reason;
      match.reversed_by = user.id || user.sub;
      match.reversed_at = new Date();
      await match.save({ transaction: t });

      await TransactionRepository.updateStatus(match.bank_transaction_id, organizationId, 'unmatched', t);

      // Audit Activity
      await ReconciliationActivity.create(
        {
          organization_id: organizationId,
          session_id: match.reconciliation_session_id,
          match_id: match.id,
          activity_type: 'MATCH_REVERSED',
          title: 'Reconciliation Match Reversed',
          description: `Match ${match.id} reversed: ${reason}`,
          actor_id: user.id || user.sub,
          correlation_id
        },
        { transaction: t }
      );

      // Outbox Event
      const event = createMatchReversedEvent(match, correlation_id);
      await OutboxEvent.create(
        {
          event_type: event.type,
          aggregate_type: 'reconciliation_match',
          aggregate_id: match.id,
          payload: event,
          status: 'pending'
        },
        { transaction: t }
      );

      return match;
    });
  }

  static async listMatches(organizationId, filters = {}, pagination = {}) {
    return MatchingRepository.list(organizationId, filters, pagination);
  }
}
