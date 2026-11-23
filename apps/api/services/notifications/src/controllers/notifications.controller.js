import { NotificationsService } from '../services/notifications.service.js';
import { queryNotificationsSchema, createNotificationSchema } from '../validators/notifications.validator.js';

export class NotificationsController {
  static async list(req, res, next) {
    try {
      const validated = queryNotificationsSchema.parse(req.query);
      const result = await NotificationsService.queryNotifications(
        req.organizationId,
        req.user.id,
        validated
      );
      res.json({
        success: true,
        data: result.notifications,
        pagination: result.pagination
      });
    } catch (err) {
      next(err);
    }
  }

  static async getUnreadCount(req, res, next) {
    try {
      const result = await NotificationsService.getUnreadCount(req.organizationId, req.user.id);
      res.json({
        success: true,
        data: result
      });
    } catch (err) {
      next(err);
    }
  }

  static async getById(req, res, next) {
    try {
      const notification = await NotificationsService.getNotificationById(
        req.organizationId,
        req.user.id,
        req.params.id
      );
      res.json({
        success: true,
        data: notification
      });
    } catch (err) {
      next(err);
    }
  }

  static async create(req, res, next) {
    try {
      const validated = createNotificationSchema.parse(req.body);
      const notification = await NotificationsService.createNotification({
        ...validated,
        organization_id: req.organizationId
      });
      res.status(201).json({
        success: true,
        data: notification
      });
    } catch (err) {
      next(err);
    }
  }

  static async markRead(req, res, next) {
    try {
      const notification = await NotificationsService.markAsRead(
        req.organizationId,
        req.user.id,
        req.params.id
      );
      res.json({
        success: true,
        data: notification
      });
    } catch (err) {
      next(err);
    }
  }

  static async markAllRead(req, res, next) {
    try {
      const result = await NotificationsService.markAllAsRead(req.organizationId, req.user.id);
      res.json({
        success: true,
        data: result
      });
    } catch (err) {
      next(err);
    }
  }

  static async archive(req, res, next) {
    try {
      const notification = await NotificationsService.archiveNotification(
        req.organizationId,
        req.user.id,
        req.params.id
      );
      res.json({
        success: true,
        data: notification
      });
    } catch (err) {
      next(err);
    }
  }
}
