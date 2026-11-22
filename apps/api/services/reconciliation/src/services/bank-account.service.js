import { BankAccountRepository } from '../repositories/bank-account.repository.js';
import { ReconciliationActivity } from '../models/index.js';
import { sequelize } from '../config/database.js';

export class BankAccountService {
  static async createBankAccount(organizationId, user, data) {
    if (!data.account_name || !data.bank_name || !data.account_number) {
      const err = new Error('account_name, bank_name, and account_number are required');
      err.statusCode = 400;
      throw err;
    }

    const hash = BankAccountRepository.hashAccountNumber(data.account_number);
    const existing = await BankAccountRepository.findByHash(hash, organizationId);
    if (existing) {
      const err = new Error('A bank account with this account number already exists in this organization');
      err.statusCode = 409;
      throw err;
    }

    return sequelize.transaction(async (t) => {
      const account = await BankAccountRepository.create(
        {
          organization_id: organizationId,
          account_name: data.account_name,
          bank_name: data.bank_name,
          account_number: data.account_number,
          account_currency: data.account_currency || 'INR',
          account_type: data.account_type || 'current',
          current_balance: data.current_balance || 0,
          notes: data.notes || null,
          created_by: user.id || user.sub
        },
        t
      );

      await ReconciliationActivity.create(
        {
          organization_id: organizationId,
          activity_type: 'BANK_ACCOUNT_CREATED',
          title: 'Bank Account Configured',
          description: `Configured ${account.bank_name} - ${account.account_name} (${account.account_identifier_masked})`,
          actor_id: user.id || user.sub
        },
        { transaction: t }
      );

      return account;
    });
  }

  static async listBankAccounts(organizationId, filters = {}, pagination = {}) {
    return BankAccountRepository.list(organizationId, filters, pagination);
  }

  static async getBankAccount(id, organizationId) {
    const account = await BankAccountRepository.findById(id, organizationId);
    if (!account) {
      const err = new Error('Bank account not found');
      err.statusCode = 404;
      throw err;
    }
    return account;
  }

  static async updateBankAccount(id, organizationId, user, data) {
    const existing = await this.getBankAccount(id, organizationId);

    return sequelize.transaction(async (t) => {
      const updated = await BankAccountRepository.update(id, organizationId, data, t);

      await ReconciliationActivity.create(
        {
          organization_id: organizationId,
          activity_type: 'BANK_ACCOUNT_UPDATED',
          title: 'Bank Account Updated',
          description: `Updated details for account ${existing.account_name}`,
          actor_id: user.id || user.sub
        },
        { transaction: t }
      );

      return updated;
    });
  }

  static async updateStatus(id, organizationId, user, status) {
    if (!['active', 'inactive', 'archived'].includes(status)) {
      const err = new Error('Invalid account status. Valid values: active, inactive, archived');
      err.statusCode = 400;
      throw err;
    }

    return this.updateBankAccount(id, organizationId, user, { account_status: status });
  }
}
