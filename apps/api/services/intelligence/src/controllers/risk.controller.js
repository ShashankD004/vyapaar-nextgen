import { RiskService } from '../services/risk.service.js';

export const RiskController = {
  async assessInvoice(req, res, next) {
    try {
      const { invoiceId } = req.body;
      const result = await RiskService.assessInvoiceRisk(req.organizationId, invoiceId);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async listAssessments(req, res, next) {
    try {
      const { limit, riskBand } = req.query;
      const records = await RiskService.listAssessments(req.organizationId, {
        limit: limit ? parseInt(limit, 10) : 50,
        riskBand
      });
      res.status(200).json({ success: true, data: records });
    } catch (err) {
      next(err);
    }
  },

  async getAssessment(req, res, next) {
    try {
      const record = await RiskService.getAssessment(req.organizationId, req.params.id);
      res.status(200).json({ success: true, data: record });
    } catch (err) {
      next(err);
    }
  }
};
