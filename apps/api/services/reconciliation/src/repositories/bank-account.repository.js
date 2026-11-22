import crypto from 'node:crypto';
import { BankAccount } from '../models/index.js';
import { Op } from 'sequelize';

export class BankAccountRepository {
  static maskAccountNumber(accountNumber) {
    if (!accountNumber) return '••••0000';
    const clean = String(accountNumber).trim();
    if (clean.length <= 4) return `••••${clean}`;
    const last4 = clean.slice(-4);
    return `••••${last4}`;
  }

  static hashAccountNumber(accountNumber) {
    if (!accountNumber) return null;
    return crypto.createHash('sha256').update(String(accountNumber).trim()).digest('hex');
  }

  static async create(data, transaction = null) {
    const masked = data.account_identifier_masked || this.maskAccountNumber(data.account_number);
    const hash = data.account_number_hash || this.hashAccountNumber(data.account_number);

    return BankAccount.create(
      {
        ...data,
        account_identifier_masked: masked,
        account_number_hash: hash
      },
      { transaction }
    );
  }

  static async findById(id, organizationId, transaction = null) {
    return BankAccount.findOne({
      where: { id, organization_id: organizationId },
      transaction
    });
  }

  static async findByHash(hash, organizationId, transaction = null) {
    if (!hash) return null;
    return BankAccount.findOne({
      where: { account_number_hash: hash, organization_id: organizationId },
      transaction
    });
  }

  static async list(organizationId, filters = {}, pagination = {}, transaction = null) {
    const where = { organization_id: organizationId };

    if (filters.status) {
      where.account_status = filters.status;
    }
    if (filters.currency) {
      where.account_currency = filters.currency;
    }
    if (filters.search) {
      where[Op.or] = [
        { account_name: { [Op.like]: `%${filters.search}%` } },
        { bank_name: { [Op.like]: `%${filters.search}%` } },
        { account_identifier_masked: { [Op.like]: `%${filters.search}%` } }
      ];
    }

    const limit = Math.min(Math.max(parseInt(pagination.limit, 10) || 20, 1), 100);
    const page = Math.max(parseInt(pagination.page, 10) || 1, 1);
    const offset = (page - 1) * limit;

    const { count, rows } = await BankAccount.findAndCountAll({
      where,
      limit,
      offset,
      order: [['created_at', 'DESC']],
      transaction
    });

    return {
      accounts: rows,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit)
      }
    };
  }

  static async update(id, organizationId, data, transaction = null) {
    const account = await this.findById(id, organizationId, transaction);
    if (!account) return null;

    if (data.account_number) {
      data.account_identifier_masked = this.maskAccountNumber(data.account_number);
      data.account_number_hash = this.hashAccountNumber(data.account_number);
      delete data.account_number;
    }

    return account.update(data, { transaction });
  }
}
