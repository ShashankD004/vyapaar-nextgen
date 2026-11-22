import { ExceptionService } from '../services/exception.service.js';
import { createExceptionSchema, resolveExceptionSchema } from '../validators/reconciliation.validator.js';

export const exceptionController = {
  async list(req, res, next) {
    try {
      const filters = {
        resolutionStatus: req.query.resolution_status,
        severity: req.query.severity,
        exceptionType: req.query.exception_type,
        sessionId: req.query.session_id
      };
      const pagination = {
        page: req.query.page,
        limit: req.query.limit
      };

      const result = await ExceptionService.listExceptions(req.organizationId, filters, pagination);
      return res.status(200).json({
        success: true,
        data: result.exceptions,
        pagination: result.pagination
      });
    } catch (err) {
      next(err);
    }
  },

  async getById(req, res, next) {
    try {
      const exc = await ExceptionService.getException(req.params.id, req.organizationId);
      return res.status(200).json({
        success: true,
        data: exc
      });
    } catch (err) {
      next(err);
    }
  },

  async create(req, res, next) {
    try {
      const parsed = createExceptionSchema.parse(req.body);
      const exc = await ExceptionService.createException(
        req.organizationId,
        req.user,
        parsed,
        req.correlationId
      );
      return res.status(201).json({
        success: true,
        message: 'Reconciliation exception recorded',
        data: exc
      });
    } catch (err) {
      next(err);
    }
  },

  async assign(req, res, next) {
    try {
      const { assigned_to } = req.body;
      const exc = await ExceptionService.assignException(
        req.params.id,
        req.organizationId,
        req.user,
        assigned_to,
        req.correlationId
      );
      return res.status(200).json({
        success: true,
        message: 'Exception assigned successfully',
        data: exc
      });
    } catch (err) {
      next(err);
    }
  },

  async resolve(req, res, next) {
    try {
      const parsed = resolveExceptionSchema.parse(req.body);
      const exc = await ExceptionService.resolveException(
        req.params.id,
        req.organizationId,
        req.user,
        parsed.resolution_notes,
        req.correlationId
      );
      return res.status(200).json({
        success: true,
        message: 'Reconciliation exception resolved',
        data: exc
      });
    } catch (err) {
      next(err);
    }
  }
};
