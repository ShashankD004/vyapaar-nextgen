import crypto from 'node:crypto';
import { BankAccountRepository } from '../repositories/bank-account.repository.js';
import { StatementRepository } from '../repositories/statement.repository.js';
import { TransactionRepository } from '../repositories/transaction.repository.js';
import { SequenceRepository } from '../repositories/sequence.repository.js';
import { parserRegistry } from '../parsers/parser-registry.js';
import { OutboxEvent, ReconciliationActivity } from '../models/index.js';
import {
  createStatementUploadedEvent,
  createStatementProcessedEvent
} from '../events/reconciliation.events.js';
import { sequelize } from '../config/database.js';
import { subMoney, addMoney, getCurrencyPrecision } from '@vyapaar/shared';

export class StatementService {
  static computeFileHash(bufferOrString) {
    return crypto.createHash('sha256').update(bufferOrString).digest('hex');
  }

  static async inspectStatement(content, format = 'csv') {
    const parser = parserRegistry.get(format);
    return parser.inspectHeaders(content);
  }

  static async uploadAndProcessStatement(organizationId, user, data, fileContent, fileName) {
    const {
      bank_account_id,
      statement_reference,
      file_format = 'csv',
      statement_start_date,
      statement_end_date,
      opening_balance,
      closing_balance,
      column_mapping = {},
      correlation_id
    } = data;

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

    if (!fileContent || fileContent.length === 0) {
      const err = new Error('Statement file content is empty or missing');
      err.statusCode = 400;
      throw err;
    }

    // 1. File Hash & Duplicate Upload Check
    const fileHash = this.computeFileHash(fileContent);
    const existing = await StatementRepository.findByHash(fileHash, organizationId, bank_account_id);
    if (existing) {
      const err = new Error(
        `Duplicate file detected: Statement '${existing.file_name}' (${existing.statement_reference}) with identical content has already been imported.`
      );
      err.statusCode = 409;
      err.isOperational = true;
      throw err;
    }

    // 2. Parse Content
    const parser = parserRegistry.get(file_format);
    const parsed = await parser.parse(fileContent, {
      organizationId,
      bankAccountId: bank_account_id,
      currency: bankAccount.account_currency,
      columnMapping: column_mapping
    });

    if (parsed.transactions.length === 0 && parsed.invalidRows.length === 0) {
      const err = new Error('No readable data rows found in uploaded statement');
      err.statusCode = 422;
      throw err;
    }

    // 3. Deduplicate Transactions against existing in DB
    const allHashes = parsed.transactions.map((tx) => tx.transaction_hash);
    const existingHashes = await TransactionRepository.findExistingHashes(organizationId, allHashes);

    const validNewTransactions = [];
    let duplicateRowsCount = 0;

    for (const tx of parsed.transactions) {
      if (existingHashes.has(tx.transaction_hash)) {
        duplicateRowsCount++;
      } else {
        validNewTransactions.push(tx);
      }
    }

    // 4. Validate opening + credits - debits = closing balance if provided
    let balanceDiscrepancy = null;
    if (opening_balance !== undefined && closing_balance !== undefined && opening_balance !== null && closing_balance !== null) {
      const precision = getCurrencyPrecision(bankAccount.account_currency);
      const computedClosing = subMoney(
        addMoney(String(opening_balance), parsed.summary.totalCredit, precision),
        parsed.summary.totalDebit,
        precision
      );
      const expectedClosing = parseFloat(closing_balance).toFixed(precision);

      if (computedClosing !== expectedClosing) {
        balanceDiscrepancy = {
          openingBalance: opening_balance,
          totalCredit: parsed.summary.totalCredit,
          totalDebit: parsed.summary.totalDebit,
          computedClosing,
          expectedClosing,
          difference: subMoney(expectedClosing, computedClosing, precision)
        };
      }
    }

    return sequelize.transaction(async (t) => {
      // Generate reference if not supplied
      const ref =
        statement_reference ||
        (await SequenceRepository.nextSequence(organizationId, 'STMT', t));

      // Create Statement record
      const statement = await StatementRepository.create(
        {
          organization_id: organizationId,
          bank_account_id: bank_account_id,
          statement_reference: ref,
          file_name: fileName || `statement_${Date.now()}.${file_format}`,
          file_hash: fileHash,
          file_format: file_format,
          statement_start_date: statement_start_date || null,
          statement_end_date: statement_end_date || null,
          opening_balance: opening_balance !== undefined ? opening_balance : null,
          closing_balance: closing_balance !== undefined ? closing_balance : null,
          currency: bankAccount.account_currency,
          total_credit: parsed.summary.totalCredit,
          total_debit: parsed.summary.totalDebit,
          total_rows: parsed.summary.totalRows,
          imported_rows: validNewTransactions.length,
          duplicate_rows: duplicateRowsCount,
          invalid_rows: parsed.invalidRows.length,
          column_mapping: column_mapping,
          validation_errors: parsed.invalidRows.length > 0 ? parsed.invalidRows : null,
          processing_status: 'processed',
          reconciliation_status: 'unreconciled',
          imported_at: new Date(),
          imported_by: user.id || user.sub
        },
        t
      );

      // Associate statement_id with valid transactions and bulk insert
      validNewTransactions.forEach((tx) => {
        tx.statement_id = statement.id;
      });

      if (validNewTransactions.length > 0) {
        await TransactionRepository.bulkCreate(validNewTransactions, t);
      }

      // Record Activity
      await ReconciliationActivity.create(
        {
          organization_id: organizationId,
          statement_id: statement.id,
          activity_type: 'STATEMENT_IMPORTED',
          title: 'Bank Statement Imported',
          description: `Imported ${validNewTransactions.length} transactions from ${statement.file_name}. ${duplicateRowsCount} duplicate(s), ${parsed.invalidRows.length} invalid row(s).`,
          actor_id: user.id || user.sub,
          correlation_id
        },
        { transaction: t }
      );

      // Create Outbox Events
      const uploadEvent = createStatementUploadedEvent(statement, user, correlation_id);
      await OutboxEvent.create(
        {
          event_type: uploadEvent.type,
          aggregate_type: 'bank_statement',
          aggregate_id: statement.id,
          payload: uploadEvent,
          status: 'pending'
        },
        { transaction: t }
      );

      const processEvent = createStatementProcessedEvent(statement, correlation_id);
      await OutboxEvent.create(
        {
          event_type: processEvent.type,
          aggregate_type: 'bank_statement',
          aggregate_id: statement.id,
          payload: processEvent,
          status: 'pending'
        },
        { transaction: t }
      );

      return {
        statement,
        importedCount: validNewTransactions.length,
        duplicateCount: duplicateRowsCount,
        invalidCount: parsed.invalidRows.length,
        invalidRows: parsed.invalidRows,
        balanceDiscrepancy
      };
    });
  }

  static async getStatement(id, organizationId) {
    const statement = await StatementRepository.findById(id, organizationId);
    if (!statement) {
      const err = new Error('Statement not found');
      err.statusCode = 404;
      throw err;
    }
    return statement;
  }

  static async listStatements(organizationId, filters = {}, pagination = {}) {
    return StatementRepository.list(organizationId, filters, pagination);
  }

  static async getStatementTransactions(statementId, organizationId, filters = {}, pagination = {}) {
    await this.getStatement(statementId, organizationId);
    return TransactionRepository.listByStatement(statementId, organizationId, filters, pagination);
  }

  static async getImportSummary(id, organizationId) {
    const statement = await this.getStatement(id, organizationId);
    return {
      statementId: statement.id,
      statementReference: statement.statement_reference,
      fileName: statement.file_name,
      bankAccount: statement.bankAccount,
      currency: statement.currency,
      totalRows: statement.total_rows,
      importedRows: statement.imported_rows,
      duplicateRows: statement.duplicate_rows,
      invalidRows: statement.invalid_rows,
      totalCredit: statement.total_credit,
      totalDebit: statement.total_debit,
      openingBalance: statement.opening_balance,
      closingBalance: statement.closing_balance,
      processingStatus: statement.processing_status,
      reconciliationStatus: statement.reconciliation_status,
      importedAt: statement.imported_at,
      validationErrors: statement.validation_errors
    };
  }
}
