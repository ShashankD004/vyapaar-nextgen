import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';
import { NotificationsController } from '../controllers/notifications.controller.js';
import { PreferencesController } from '../controllers/preferences.controller.js';

export const notificationsRouter = Router();

notificationsRouter.use(authenticate, organizationContext);

// User notification preferences
notificationsRouter.get(
  '/preferences',
  requirePermission('notifications.preferences.read'),
  PreferencesController.getPreferences
);
notificationsRouter.put(
  '/preferences',
  requirePermission('notifications.preferences.manage'),
  PreferencesController.updatePreferences
);

// Unread count badge
notificationsRouter.get(
  '/unread-count',
  requirePermission('notifications.read'),
  NotificationsController.getUnreadCount
);

// Mark all as read
notificationsRouter.post(
  '/mark-all-read',
  requirePermission('notifications.manage'),
  NotificationsController.markAllRead
);

// Individual notification operations
notificationsRouter.get(
  '/events',
  requirePermission('notifications.read'),
  NotificationsController.list
);
notificationsRouter.get(
  '/',
  requirePermission('notifications.read'),
  NotificationsController.list
);
notificationsRouter.post(
  '/',
  requirePermission('notifications.manage'),
  NotificationsController.create
);
notificationsRouter.get(
  '/:id',
  requirePermission('notifications.read'),
  NotificationsController.getById
);
notificationsRouter.patch(
  '/:id/read',
  requirePermission('notifications.manage'),
  NotificationsController.markRead
);
notificationsRouter.patch(
  '/:id/archive',
  requirePermission('notifications.manage'),
  NotificationsController.archive
);
