import { BankStatement, BankTransaction } from '../models/index.js';
import { Op } from 'sequelize';

export class StatementRepository {
  static async create(data, transaction = null) {
    return BankStatement.create(data, { transaction });
  }

  static async findById(id, organizationId, transaction = null) {
    return BankStatement.findOne({
      where: { id, organization_id: organizationId },
      include: [
        { association: 'bankAccount', attributes: ['id', 'account_name', 'bank_name', 'account_identifier_masked', 'account_currency'] },
        { association: 'transactions' }
      ],
      transaction
    });
  }

  static async findByHash(fileHash, organizationId, bankAccountId = null, transaction = null) {
    const where = { organization_id: organizationId, file_hash: fileHash };
    if (bankAccountId) {
      where.bank_account_id = bankAccountId;
    }
    return BankStatement.findOne({ where, transaction });
  }

  static async list(organizationId, filters = {}, pagination = {}, transaction = null) {
    const where = { organization_id: organizationId };

    if (filters.bankAccountId) {
      where.bank_account_id = filters.bankAccountId;
    }
    if (filters.processingStatus) {
      where.processing_status = filters.processingStatus;
    }
    if (filters.reconciliationStatus) {
      where.reconciliation_status = filters.reconciliationStatus;
    }
    if (filters.search) {
      where[Op.or] = [
        { statement_reference: { [Op.like]: `%${filters.search}%` } },
        { file_name: { [Op.like]: `%${filters.search}%` } }
      ];
    }

    const limit = Math.min(Math.max(parseInt(pagination.limit, 10) || 20, 1), 100);
    const page = Math.max(parseInt(pagination.page, 10) || 1, 1);
    const offset = (page - 1) * limit;

    const { count, rows } = await BankStatement.findAndCountAll({
      where,
      limit,
      offset,
      order: [['imported_at', 'DESC']],
      include: [{ association: 'bankAccount', attributes: ['id', 'account_name', 'bank_name', 'account_identifier_masked', 'account_currency'] }],
      transaction
    });

    return {
      statements: rows,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit)
      }
    };
  }

  static async update(id, organizationId, data, transaction = null) {
    const statement = await this.findById(id, organizationId, transaction);
    if (!statement) return null;
    return statement.update(data, { transaction });
  }
}
