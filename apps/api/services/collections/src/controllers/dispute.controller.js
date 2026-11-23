import { DisputeService } from '../services/dispute.service.js';

export class DisputeController {
  static async createDispute(req, res, next) {
    try {
      const dispute = await DisputeService.createDispute(
        req.organizationId,
        req.body,
        req.user,
        req.headers['x-correlation-id']
      );
      return res.status(201).json({
        success: true,
        data: dispute,
        message: 'Dispute opened successfully'
      });
    } catch (err) {
      return next(err);
    }
  }

  static async getDisputeById(req, res, next) {
    try {
      const d = await DisputeService.getDisputeById(req.params.id, req.organizationId);
      return res.status(200).json({
        success: true,
        data: d
      });
    } catch (err) {
      return next(err);
    }
  }

  static async listDisputes(req, res, next) {
    try {
      const filters = {
        caseId: req.query.caseId,
        customerId: req.query.customerId,
        invoiceId: req.query.invoiceId,
        status: req.query.status,
        type: req.query.type,
        assignedTo: req.query.assignedTo
      };
      const pagination = {
        page: req.query.page,
        limit: req.query.limit
      };

      const result = await DisputeService.listDisputes(req.organizationId, filters, pagination);
      return res.status(200).json({
        success: true,
        data: result.disputes,
        pagination: result.pagination
      });
    } catch (err) {
      return next(err);
    }
  }

  static async assignDispute(req, res, next) {
    try {
      const updated = await DisputeService.assignDispute(
        req.params.id,
        req.organizationId,
        req.body.assignedTo,
        req.body.assignedToName
      );
      return res.status(200).json({
        success: true,
        data: updated,
        message: 'Dispute assigned successfully'
      });
    } catch (err) {
      return next(err);
    }
  }

  static async updateStatus(req, res, next) {
    try {
      const updated = await DisputeService.updateStatus(
        req.params.id,
        req.organizationId,
        req.body.status
      );
      return res.status(200).json({
        success: true,
        data: updated,
        message: 'Dispute status updated'
      });
    } catch (err) {
      return next(err);
    }
  }

  static async resolveDispute(req, res, next) {
    try {
      const resolved = await DisputeService.resolveDispute(
        req.params.id,
        req.organizationId,
        req.body,
        req.user,
        req.headers['x-correlation-id']
      );
      return res.status(200).json({
        success: true,
        data: resolved,
        message: 'Dispute resolved successfully'
      });
    } catch (err) {
      return next(err);
    }
  }
}
