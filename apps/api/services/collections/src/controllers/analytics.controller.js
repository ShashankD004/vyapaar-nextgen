import { DashboardService } from '../services/dashboard.service.js';
import { AgingService } from '../services/aging.service.js';
import { PrioritizationEngine } from '../rules/prioritization-engine.js';

export class AnalyticsController {
  static async getDashboard(req, res, next) {
    try {
      const token = req.headers.authorization;
      const data = await DashboardService.getSummary(req.organizationId, new Date(), token);
      return res.status(200).json({
        success: true,
        data
      });
    } catch (err) {
      return next(err);
    }
  }

  static async getAging(req, res, next) {
    try {
      const token = req.headers.authorization;
      const asOf = req.query.asOfDate ? new Date(req.query.asOfDate) : new Date();
      const report = await AgingService.getAgingReport(req.organizationId, asOf, token);
      return res.status(200).json({
        success: true,
        data: report
      });
    } catch (err) {
      return next(err);
    }
  }

  static async calculatePriorities(req, res, next) {
    try {
      const result = PrioritizationEngine.calculatePriority(req.body || {});
      return res.status(200).json({
        success: true,
        data: result
      });
    } catch (err) {
      return next(err);
    }
  }
}
