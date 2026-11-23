import { PromiseService } from '../services/promise.service.js';

export class PromiseController {
  static async createPromise(req, res, next) {
    try {
      const promise = await PromiseService.createPromise(
        req.organizationId,
        req.body,
        req.user,
        req.headers['x-correlation-id']
      );
      return res.status(201).json({
        success: true,
        data: promise,
        message: 'Promise-to-pay recorded successfully'
      });
    } catch (err) {
      return next(err);
    }
  }

  static async getPromiseById(req, res, next) {
    try {
      const p = await PromiseService.getPromiseById(req.params.id, req.organizationId);
      return res.status(200).json({
        success: true,
        data: p
      });
    } catch (err) {
      return next(err);
    }
  }

  static async listPromises(req, res, next) {
    try {
      const filters = {
        caseId: req.query.caseId,
        customerId: req.query.customerId,
        invoiceId: req.query.invoiceId,
        status: req.query.status,
        dueToday: req.query.dueToday === 'true',
        upcoming: req.query.upcoming === 'true',
        broken: req.query.broken === 'true'
      };
      const pagination = {
        page: req.query.page,
        limit: req.query.limit
      };

      const result = await PromiseService.listPromises(req.organizationId, filters, pagination);
      return res.status(200).json({
        success: true,
        data: result.promises,
        pagination: result.pagination
      });
    } catch (err) {
      return next(err);
    }
  }

  static async cancelPromise(req, res, next) {
    try {
      const cancelled = await PromiseService.cancelPromise(
        req.params.id,
        req.organizationId,
        req.body.reason
      );
      return res.status(200).json({
        success: true,
        data: cancelled,
        message: 'Promise cancelled'
      });
    } catch (err) {
      return next(err);
    }
  }

  static async evaluatePastDue(req, res, next) {
    try {
      const results = await PromiseService.evaluatePendingPromises(
        req.organizationId,
        new Date(),
        req.headers['x-correlation-id']
      );
      return res.status(200).json({
        success: true,
        data: results,
        message: `Evaluated ${results.length} past-due promise(s)`
      });
    } catch (err) {
      return next(err);
    }
  }
}
