import { BankAccount, BankStatement, BankTransaction, ReconciliationMatch, ReconciliationException } from '../models/index.js';
import { upstreamClientService } from './upstream-client.service.js';
import { addMoney, formatMoney, getCurrencyPrecision } from '@vyapaar/shared';
import { DEFAULT_CURRENCY } from '../constants/reconciliation.constants.js';
import { Op } from 'sequelize';

export class ReportService {
  static async getDashboardSummary(organizationId, token = null) {
    const bankAccountsCount = await BankAccount.count({
      where: { organization_id: organizationId, account_status: 'active' }
    });

    const statementsCount = await BankStatement.count({
      where: { organization_id: organizationId }
    });

    const totalTransactions = await BankTransaction.count({
      where: { organization_id: organizationId }
    });

    const matchedTransactions = await BankTransaction.count({
      where: { organization_id: organizationId, matching_status: 'matched' }
    });

    const unmatchedTransactions = await BankTransaction.count({
      where: { organization_id: organizationId, matching_status: 'unmatched' }
    });

    const autoMatchedCount = await ReconciliationMatch.count({
      where: {
        organization_id: organizationId,
        match_type: 'auto',
        match_status: ['suggested', 'confirmed', 'approved']
      }
    });

    const manualMatchedCount = await ReconciliationMatch.count({
      where: {
        organization_id: organizationId,
        match_type: 'manual',
        match_status: ['suggested', 'confirmed', 'approved']
      }
    });

    const openExceptionsCount = await ReconciliationException.count({
      where: { organization_id: organizationId, resolution_status: 'open' }
    });

    // Sum credit/debit statement totals per currency
    const transactions = await BankTransaction.findAll({
      where: { organization_id: organizationId },
      attributes: ['currency', 'credit_amount', 'debit_amount', 'matching_status']
    });

    const currencyTotals = {};

    for (const tx of transactions) {
      const cur = tx.currency || DEFAULT_CURRENCY;
      if (!currencyTotals[cur]) {
        currencyTotals[cur] = {
          currency: cur,
          totalCredits: '0.00',
          totalDebits: '0.00',
          matchedCredits: '0.00',
          unmatchedCredits: '0.00',
          matchedDebits: '0.00',
          unmatchedDebits: '0.00'
        };
      }

      const p = getCurrencyPrecision(cur);
      const isMatched = tx.matching_status === 'matched';

      if (parseFloat(tx.credit_amount) > 0) {
        currencyTotals[cur].totalCredits = addMoney(currencyTotals[cur].totalCredits, tx.credit_amount, p);
        if (isMatched) {
          currencyTotals[cur].matchedCredits = addMoney(currencyTotals[cur].matchedCredits, tx.credit_amount, p);
        } else {
          currencyTotals[cur].unmatchedCredits = addMoney(currencyTotals[cur].unmatchedCredits, tx.credit_amount, p);
        }
      }

      if (parseFloat(tx.debit_amount) > 0) {
        currencyTotals[cur].totalDebits = addMoney(currencyTotals[cur].totalDebits, tx.debit_amount, p);
        if (isMatched) {
          currencyTotals[cur].matchedDebits = addMoney(currencyTotals[cur].matchedDebits, tx.debit_amount, p);
        } else {
          currencyTotals[cur].unmatchedDebits = addMoney(currencyTotals[cur].unmatchedDebits, tx.debit_amount, p);
        }
      }
    }

    // Query recorded payments from Payments Service
    const payments = await upstreamClientService.listPayments(organizationId, {}, token);
    const matchedPaymentIds = new Set(
      (
        await ReconciliationMatch.findAll({
          where: {
            organization_id: organizationId,
            match_status: ['suggested', 'confirmed', 'approved']
          },
          attributes: ['payment_id']
        })
      ).map((m) => m.payment_id)
    );

    const unmatchedPaymentsCount = payments.filter((p) => !matchedPaymentIds.has(p.id)).length;

    const completionRate =
      totalTransactions > 0
        ? Math.round((matchedTransactions / totalTransactions) * 100)
        : 100;

    return {
      bankAccountsCount,
      statementsCount,
      totalTransactions,
      matchedTransactions,
      unmatchedTransactions,
      autoMatchedCount,
      manualMatchedCount,
      openExceptionsCount,
      unmatchedPaymentsCount,
      completionRate,
      currencyBreakdowns: Object.values(currencyTotals)
    };
  }

  static async getUnmatchedTransactionsReport(organizationId, filters = {}) {
    const where = {
      organization_id: organizationId,
      matching_status: 'unmatched'
    };

    if (filters.bankAccountId) where.bank_account_id = filters.bankAccountId;
    if (filters.transactionType) where.transaction_type = filters.transactionType;
    if (filters.currency) where.currency = filters.currency;

    return BankTransaction.findAll({
      where,
      order: [['transaction_date', 'ASC']]
    });
  }

  static async getDiscrepanciesReport(organizationId, filters = {}) {
    const where = { organization_id: organizationId };
    if (filters.resolutionStatus) where.resolution_status = filters.resolutionStatus;
    if (filters.severity) where.severity = filters.severity;

    return ReconciliationException.findAll({
      where,
      order: [['created_at', 'DESC']]
    });
  }
}
