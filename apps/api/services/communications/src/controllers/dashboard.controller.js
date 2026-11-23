import { CommunicationService } from '../services/communication.service.js';

export class DashboardController {
  static async getDashboardMetrics(req, res, next) {
    try {
      const metrics = await CommunicationService.getDashboardMetrics(req.organizationId);
      return res.status(200).json({
        success: true,
        data: metrics
      });
    } catch (err) {
      next(err);
    }
  }
}
