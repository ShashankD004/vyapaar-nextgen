import { BankTransaction } from '../models/index.js';
import { Op } from 'sequelize';

export class TransactionRepository {
  static async bulkCreate(transactions, transaction = null) {
    return BankTransaction.bulkCreate(transactions, { transaction });
  }

  static async findById(id, organizationId, transaction = null) {
    return BankTransaction.findOne({
      where: { id, organization_id: organizationId },
      include: [
        { association: 'statement', attributes: ['id', 'statement_reference', 'file_name'] },
        { association: 'bankAccount', attributes: ['id', 'account_name', 'bank_name', 'account_identifier_masked'] },
        { association: 'matches' },
        { association: 'exceptions' }
      ],
      transaction
    });
  }

  static async findExistingHashes(organizationId, hashes, transaction = null) {
    if (!hashes || hashes.length === 0) return new Set();
    const rows = await BankTransaction.findAll({
      where: {
        organization_id: organizationId,
        transaction_hash: { [Op.in]: hashes }
      },
      attributes: ['transaction_hash'],
      transaction
    });
    return new Set(rows.map((r) => r.transaction_hash));
  }

  static async listByStatement(statementId, organizationId, filters = {}, pagination = {}, transaction = null) {
    const where = {
      statement_id: statementId,
      organization_id: organizationId
    };

    if (filters.matchingStatus) {
      where.matching_status = filters.matchingStatus;
    }
    if (filters.transactionType) {
      where.transaction_type = filters.transactionType;
    }
    if (filters.search) {
      where[Op.or] = [
        { description: { [Op.like]: `%${filters.search}%` } },
        { transaction_reference: { [Op.like]: `%${filters.search}%` } },
        { counterparty_name: { [Op.like]: `%${filters.search}%` } }
      ];
    }

    const limit = Math.min(Math.max(parseInt(pagination.limit, 10) || 50, 1), 200);
    const page = Math.max(parseInt(pagination.page, 10) || 1, 1);
    const offset = (page - 1) * limit;

    const { count, rows } = await BankTransaction.findAndCountAll({
      where,
      limit,
      offset,
      order: [['transaction_date', 'ASC'], ['created_at', 'ASC']],
      include: [{ association: 'matches' }],
      transaction
    });

    return {
      transactions: rows,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit)
      }
    };
  }

  static async listUnmatched(organizationId, bankAccountId = null, filters = {}, transaction = null) {
    const where = {
      organization_id: organizationId,
      matching_status: { [Op.in]: ['unmatched', 'partially_matched'] }
    };

    if (bankAccountId) {
      where.bank_account_id = bankAccountId;
    }
    if (filters.transactionType) {
      where.transaction_type = filters.transactionType;
    }
    if (filters.currency) {
      where.currency = filters.currency;
    }
    if (filters.dateFrom) {
      where.transaction_date = { ...(where.transaction_date || {}), [Op.gte]: filters.dateFrom };
    }
    if (filters.dateTo) {
      where.transaction_date = { ...(where.transaction_date || {}), [Op.lte]: filters.dateTo };
    }

    return BankTransaction.findAll({
      where,
      order: [['transaction_date', 'ASC']],
      transaction
    });
  }

  static async updateStatus(id, organizationId, status, transaction = null) {
    return BankTransaction.update(
      { matching_status: status },
      { where: { id, organization_id: organizationId }, transaction }
    );
  }
}
