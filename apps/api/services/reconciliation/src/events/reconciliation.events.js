import { createEventEnvelope } from '@vyapaar/shared';
import { RECONCILIATION_EVENT_TYPES } from '../constants/reconciliation.constants.js';

export function createStatementUploadedEvent(statement, user, correlationId) {
  return createEventEnvelope({
    type: RECONCILIATION_EVENT_TYPES.STATEMENT_UPLOADED,
    source: '/services/reconciliation-service',
    correlationId,
    data: {
      statementId: statement.id,
      organizationId: statement.organization_id,
      bankAccountId: statement.bank_account_id,
      statementReference: statement.statement_reference,
      fileName: statement.file_name,
      fileHash: statement.file_hash,
      totalRows: statement.total_rows,
      importedRows: statement.imported_rows,
      invalidRows: statement.invalid_rows,
      totalCredit: statement.total_credit,
      totalDebit: statement.total_debit,
      currency: statement.currency,
      importedBy: user.id || user.sub,
      importedAt: statement.imported_at
    }
  });
}

export function createStatementProcessedEvent(statement, correlationId) {
  return createEventEnvelope({
    type: RECONCILIATION_EVENT_TYPES.STATEMENT_PROCESSED,
    source: '/services/reconciliation-service',
    correlationId,
    data: {
      statementId: statement.id,
      organizationId: statement.organization_id,
      bankAccountId: statement.bank_account_id,
      statementReference: statement.statement_reference,
      processingStatus: statement.processing_status,
      importedRows: statement.imported_rows,
      totalCredit: statement.total_credit,
      totalDebit: statement.total_debit
    }
  });
}

export function createMatchConfirmedEvent(match, correlationId) {
  return createEventEnvelope({
    type: RECONCILIATION_EVENT_TYPES.MATCH_CONFIRMED,
    source: '/services/reconciliation-service',
    correlationId,
    data: {
      matchId: match.id,
      organizationId: match.organization_id,
      sessionId: match.reconciliation_session_id,
      bankTransactionId: match.bank_transaction_id,
      paymentId: match.payment_id,
      paymentReference: match.payment_reference_snapshot,
      matchedAmount: match.matched_amount,
      currency: match.currency,
      confidenceScore: match.confidence_score,
      ruleApplied: match.rule_applied,
      matchType: match.match_type,
      matchedBy: match.matched_by,
      matchedAt: match.matched_at
    }
  });
}

export function createMatchReversedEvent(match, correlationId) {
  return createEventEnvelope({
    type: RECONCILIATION_EVENT_TYPES.MATCH_REVERSED,
    source: '/services/reconciliation-service',
    correlationId,
    data: {
      matchId: match.id,
      organizationId: match.organization_id,
      bankTransactionId: match.bank_transaction_id,
      paymentId: match.payment_id,
      reversalReason: match.reversal_reason,
      reversedBy: match.reversed_by,
      reversedAt: match.reversed_at
    }
  });
}

export function createExceptionCreatedEvent(exception, correlationId) {
  return createEventEnvelope({
    type: RECONCILIATION_EVENT_TYPES.EXCEPTION_CREATED,
    source: '/services/reconciliation-service',
    correlationId,
    data: {
      exceptionId: exception.id,
      organizationId: exception.organization_id,
      sessionId: exception.reconciliation_session_id,
      bankTransactionId: exception.bank_transaction_id,
      paymentId: exception.payment_id,
      exceptionType: exception.exception_type,
      severity: exception.severity,
      description: exception.description,
      discrepancyAmount: exception.discrepancy_amount,
      currency: exception.currency
    }
  });
}

export function createSessionCompletedEvent(session, correlationId) {
  return createEventEnvelope({
    type: RECONCILIATION_EVENT_TYPES.SESSION_COMPLETED,
    source: '/services/reconciliation-service',
    correlationId,
    data: {
      sessionId: session.id,
      organizationId: session.organization_id,
      bankAccountId: session.bank_account_id,
      sessionReference: session.session_reference,
      totalBankTransactions: session.total_bank_transactions,
      matchedTransactions: session.matched_transactions,
      unmatchedTransactions: session.unmatched_transactions,
      discrepancyCount: session.discrepancy_count,
      matchedAmount: session.matched_amount,
      completedBy: session.completed_by,
      completedAt: session.completed_at
    }
  });
}

export function createSessionApprovedEvent(session, correlationId) {
  return createEventEnvelope({
    type: RECONCILIATION_EVENT_TYPES.SESSION_APPROVED,
    source: '/services/reconciliation-service',
    correlationId,
    data: {
      sessionId: session.id,
      organizationId: session.organization_id,
      bankAccountId: session.bank_account_id,
      sessionReference: session.session_reference,
      approvedBy: session.approved_by,
      approvedAt: session.approved_at,
      approvalNotes: session.approval_notes
    }
  });
}
