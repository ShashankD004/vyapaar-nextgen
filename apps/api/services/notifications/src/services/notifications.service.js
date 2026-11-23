import crypto from 'node:crypto';
import { Op } from 'sequelize';
import { Notification, OutboxEvent, withTransaction } from '../models/index.js';
import { NOTIFICATION_EVENTS, NOTIFICATION_STATUSES } from '../constants/notifications.constants.js';
import { PreferencesService } from './preferences.service.js';
import { NotFoundError } from '@vyapaar/shared';

const PRIORITY_RANKS = {
  low: 1,
  normal: 2,
  high: 3,
  urgent: 4
};

export class NotificationsService {
  /**
   * Creates an in-app notification checking recipient preferences.
   */
  static async createNotification(notificationData, externalTx = null) {
    const execute = async (tx) => {
      const {
        organization_id,
        recipient_id,
        category = 'system',
        priority = 'normal',
        title,
        body,
        action_url,
        resource_type,
        resource_id,
        data,
        source_event_id
      } = notificationData;

      // 1. Check recipient alert preferences
      const prefs = await PreferencesService.getPreferences(organization_id, recipient_id);

      if (!prefs.in_app_enabled) {
        return null; // Delivery suppressed by user preference
      }

      if (Array.isArray(prefs.enabled_categories) && !prefs.enabled_categories.includes(category)) {
        return null; // Category suppressed
      }

      const reqRank = PRIORITY_RANKS[priority] || 2;
      const minRank = PRIORITY_RANKS[prefs.min_priority] || 1;
      if (reqRank < minRank) {
        return null; // Below minimum priority threshold
      }

      // 2. Persist notification
      const notification = await Notification.create(
        {
          id: crypto.randomUUID(),
          organization_id,
          recipient_id,
          category,
          priority,
          title,
          body,
          action_url: action_url || null,
          resource_type: resource_type || null,
          resource_id: resource_id || null,
          status: NOTIFICATION_STATUSES.UNREAD,
          data: data || null,
          source_event_id: source_event_id || null
        },
        { transaction: tx }
      );

      // 3. Publish to Outbox
      await OutboxEvent.create(
        {
          id: crypto.randomUUID(),
          aggregate_type: 'notification',
          aggregate_id: notification.id,
          event_type: NOTIFICATION_EVENTS.NOTIFICATION_CREATED,
          payload: {
            id: notification.id,
            organization_id,
            recipient_id,
            category,
            priority,
            title,
            created_at: notification.created_at
          },
          status: 'PENDING'
        },
        { transaction: tx }
      );

      return notification;
    };

    if (externalTx) {
      return execute(externalTx);
    }
    return withTransaction(execute);
  }

  /**
   * Queries in-app notifications for current user with filters & pagination.
   */
  static async queryNotifications(organizationId, recipientId, filters = {}) {
    const { status, category, priority, page = 1, limit = 20 } = filters;

    const where = {
      organization_id: organizationId,
      recipient_id: recipientId
    };

    if (status) where.status = status;
    if (category) where.category = category;
    if (priority) where.priority = priority;

    const offset = (Number(page) - 1) * Number(limit);

    const { count, rows } = await Notification.findAndCountAll({
      where,
      limit: Number(limit),
      offset: Number(offset),
      order: [['created_at', 'DESC']]
    });

    return {
      notifications: rows,
      pagination: {
        totalCount: count,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(count / Number(limit))
      }
    };
  }

  /**
   * Fast count of unread notifications for badge indicator.
   */
  static async getUnreadCount(organizationId, recipientId) {
    const unreadCount = await Notification.count({
      where: {
        organization_id: organizationId,
        recipient_id: recipientId,
        status: NOTIFICATION_STATUSES.UNREAD
      }
    });

    return { unreadCount };
  }

  /**
   * Retrieves single notification by ID ensuring tenant & recipient ownership.
   */
  static async getNotificationById(organizationId, recipientId, id) {
    const notification = await Notification.findOne({
      where: {
        id,
        organization_id: organizationId,
        recipient_id: recipientId
      }
    });

    if (!notification) {
      throw new NotFoundError(`Notification with ID ${id} not found`);
    }

    return notification;
  }

  /**
   * Marks a single notification as read.
   */
  static async markAsRead(organizationId, recipientId, id) {
    const notification = await this.getNotificationById(organizationId, recipientId, id);

    if (notification.status !== NOTIFICATION_STATUSES.READ) {
      await withTransaction(async (tx) => {
        await notification.update(
          {
            status: NOTIFICATION_STATUSES.READ,
            read_at: new Date()
          },
          { transaction: tx }
        );

        await OutboxEvent.create(
          {
            id: crypto.randomUUID(),
            aggregate_type: 'notification',
            aggregate_id: notification.id,
            event_type: NOTIFICATION_EVENTS.NOTIFICATION_READ,
            payload: {
              id: notification.id,
              organization_id: organizationId,
              recipient_id: recipientId,
              read_at: notification.read_at
            },
            status: 'PENDING'
          },
          { transaction: tx }
        );
      });
    }

    return notification;
  }

  /**
   * Marks all unread notifications as read for this user.
   */
  static async markAllAsRead(organizationId, recipientId) {
    const [updatedCount] = await Notification.update(
      {
        status: NOTIFICATION_STATUSES.READ,
        read_at: new Date()
      },
      {
        where: {
          organization_id: organizationId,
          recipient_id: recipientId,
          status: NOTIFICATION_STATUSES.UNREAD
        }
      }
    );

    return { updatedCount };
  }

  /**
   * Archives a notification.
   */
  static async archiveNotification(organizationId, recipientId, id) {
    const notification = await this.getNotificationById(organizationId, recipientId, id);

    await withTransaction(async (tx) => {
      await notification.update(
        {
          status: NOTIFICATION_STATUSES.ARCHIVED,
          archived_at: new Date()
        },
        { transaction: tx }
      );

      await OutboxEvent.create(
        {
          id: crypto.randomUUID(),
          aggregate_type: 'notification',
          aggregate_id: notification.id,
          event_type: NOTIFICATION_EVENTS.NOTIFICATION_ARCHIVED,
          payload: {
            id: notification.id,
            organization_id: organizationId,
            recipient_id: recipientId,
            archived_at: notification.archived_at
          },
          status: 'PENDING'
        },
        { transaction: tx }
      );
    });

    return notification;
  }
}
