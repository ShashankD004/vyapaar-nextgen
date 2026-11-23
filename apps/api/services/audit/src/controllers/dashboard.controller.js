import { AuditService } from '../services/audit.service.js';

export class DashboardController {
  static async getSummary(req, res, next) {
    try {
      const summary = await AuditService.getDashboardSummary(req.organizationId);
      res.json({
        success: true,
        data: summary
      });
    } catch (err) {
      next(err);
    }
  }
}
