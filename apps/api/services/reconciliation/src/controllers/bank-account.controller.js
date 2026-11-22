import { BankAccountService } from '../services/bank-account.service.js';
import { createBankAccountSchema, updateBankAccountSchema } from '../validators/reconciliation.validator.js';

export const bankAccountController = {
  async create(req, res, next) {
    try {
      const parsed = createBankAccountSchema.parse(req.body);
      const account = await BankAccountService.createBankAccount(req.organizationId, req.user, parsed);
      return res.status(201).json({
        success: true,
        message: 'Bank account created successfully',
        data: account
      });
    } catch (err) {
      next(err);
    }
  },

  async list(req, res, next) {
    try {
      const filters = {
        status: req.query.status,
        currency: req.query.currency,
        search: req.query.search
      };
      const pagination = {
        page: req.query.page,
        limit: req.query.limit
      };

      const result = await BankAccountService.listBankAccounts(req.organizationId, filters, pagination);
      return res.status(200).json({
        success: true,
        data: result.accounts,
        pagination: result.pagination
      });
    } catch (err) {
      next(err);
    }
  },

  async getById(req, res, next) {
    try {
      const account = await BankAccountService.getBankAccount(req.params.id, req.organizationId);
      return res.status(200).json({
        success: true,
        data: account
      });
    } catch (err) {
      next(err);
    }
  },

  async update(req, res, next) {
    try {
      const parsed = updateBankAccountSchema.parse(req.body);
      const updated = await BankAccountService.updateBankAccount(
        req.params.id,
        req.organizationId,
        req.user,
        parsed
      );
      return res.status(200).json({
        success: true,
        message: 'Bank account updated successfully',
        data: updated
      });
    } catch (err) {
      next(err);
    }
  },

  async updateStatus(req, res, next) {
    try {
      const { status } = req.body;
      const updated = await BankAccountService.updateStatus(
        req.params.id,
        req.organizationId,
        req.user,
        status
      );
      return res.status(200).json({
        success: true,
        message: `Bank account status changed to ${status}`,
        data: updated
      });
    } catch (err) {
      next(err);
    }
  }
};
