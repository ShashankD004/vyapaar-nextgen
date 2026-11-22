import { SessionService } from '../services/session.service.js';
import { createSessionSchema, approveSessionSchema } from '../validators/reconciliation.validator.js';

export const sessionController = {
  async create(req, res, next) {
    try {
      const parsed = createSessionSchema.parse(req.body);
      const session = await SessionService.createSession(req.organizationId, req.user, parsed);
      return res.status(201).json({
        success: true,
        message: 'Reconciliation session initialized',
        data: session
      });
    } catch (err) {
      next(err);
    }
  },

  async list(req, res, next) {
    try {
      const filters = {
        bankAccountId: req.query.bank_account_id,
        status: req.query.status
      };
      const pagination = {
        page: req.query.page,
        limit: req.query.limit
      };

      const result = await SessionService.listSessions(req.organizationId, filters, pagination);
      return res.status(200).json({
        success: true,
        data: result.sessions,
        pagination: result.pagination
      });
    } catch (err) {
      next(err);
    }
  },

  async getById(req, res, next) {
    try {
      const session = await SessionService.getSession(req.params.id, req.organizationId);
      return res.status(200).json({
        success: true,
        data: session
      });
    } catch (err) {
      next(err);
    }
  },

  async complete(req, res, next) {
    try {
      const session = await SessionService.completeSession(
        req.params.id,
        req.organizationId,
        req.user,
        req.correlationId
      );
      return res.status(200).json({
        success: true,
        message: 'Reconciliation session completed and queued for review',
        data: session
      });
    } catch (err) {
      next(err);
    }
  },

  async approve(req, res, next) {
    try {
      const parsed = approveSessionSchema.parse(req.body);
      const session = await SessionService.approveSession(
        req.params.id,
        req.organizationId,
        req.user,
        parsed.approval_notes,
        req.correlationId
      );
      return res.status(200).json({
        success: true,
        message: 'Reconciliation session formally approved',
        data: session
      });
    } catch (err) {
      next(err);
    }
  }
};
