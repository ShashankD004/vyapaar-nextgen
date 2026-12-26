import { CaseService } from '../services/case.service.js';

export class CaseController {
  static async createCase(req, res, next) {
    try {
      const newCase = await CaseService.createCase(
        req.organizationId,
        req.body,
        req.user,
        req.headers['x-correlation-id'],
        req.headers.authorization
      );
      return res.status(201).json({
        success: true,
        data: newCase,
        message: 'Collection case created successfully'
      });
    } catch (err) {
      return next(err);
    }
  }

  static async getCaseById(req, res, next) {
    try {
      const c = await CaseService.getCaseById(req.params.id, req.organizationId);
      return res.status(200).json({
        success: true,
        data: c
      });
    } catch (err) {
      return next(err);
    }
  }

  static async listCases(req, res, next) {
    try {
      const filters = {
        customerId: req.query.customerId,
        invoiceId: req.query.invoiceId,
        status: req.query.status,
        priority: req.query.priority,
        collectorId: req.query.collectorId,
        caseType: req.query.caseType,
        search: req.query.search
      };
      const pagination = {
        page: req.query.page,
        limit: req.query.limit
      };

      const result = await CaseService.listCases(req.organizationId, filters, pagination);
      return res.status(200).json({
        success: true,
        data: result.cases,
        pagination: result.pagination
      });
    } catch (err) {
      return next(err);
    }
  }

  static async assignCollector(req, res, next) {
    try {
      const updated = await CaseService.assignCollector(
        req.params.id,
        req.organizationId,
        req.body,
        req.user,
        req.headers['x-correlation-id']
      );
      return res.status(200).json({
        success: true,
        data: updated,
        message: 'Collector assigned successfully'
      });
    } catch (err) {
      return next(err);
    }
  }

  static async updateStatus(req, res, next) {
    try {
      const updated = await CaseService.updateStatus(
        req.params.id,
        req.organizationId,
        req.body.status,
        req.body.reason,
        req.user
      );
      return res.status(200).json({
        success: true,
        data: updated,
        message: 'Case status updated successfully'
      });
    } catch (err) {
      return next(err);
    }
  }

  static async updatePriority(req, res, next) {
    try {
      const updated = await CaseService.updatePriority(
        req.params.id,
        req.organizationId,
        req.body,
        req.user,
        req.headers['x-correlation-id']
      );
      return res.status(200).json({
        success: true,
        data: updated,
        message: 'Case priority updated successfully'
      });
    } catch (err) {
      return next(err);
    }
  }

  static async closeCase(req, res, next) {
    try {
      const updated = await CaseService.closeCase(
        req.params.id,
        req.organizationId,
        req.body,
        req.user,
        req.headers['x-correlation-id']
      );
      return res.status(200).json({
        success: true,
        data: updated,
        message: 'Case closed successfully'
      });
    } catch (err) {
      return next(err);
    }
  }
}
