import { ActivityService } from '../services/activity.service.js';

export class ActivityController {
  static async logActivity(req, res, next) {
    try {
      const activity = await ActivityService.logActivity(
        req.organizationId,
        req.params.id,
        req.body,
        req.user
      );
      return res.status(201).json({
        success: true,
        data: activity,
        message: 'Activity recorded successfully'
      });
    } catch (err) {
      return next(err);
    }
  }

  static async listActivities(req, res, next) {
    try {
      const activities = await ActivityService.listActivities(req.organizationId, req.params.id);
      return res.status(200).json({
        success: true,
        data: activities
      });
    } catch (err) {
      return next(err);
    }
  }
}
