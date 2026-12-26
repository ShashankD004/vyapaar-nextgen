import { z } from 'zod';
import { NOTIFICATION_PRIORITIES, NOTIFICATION_STATUSES } from '../constants/notifications.constants.js';

export const queryNotificationsSchema = z.object({
  status: z.preprocess(
    (v) => (typeof v === 'string' ? v.toLowerCase() : v),
    z.nativeEnum(NOTIFICATION_STATUSES).optional()
  ),
  category: z.string().optional(),
  priority: z.preprocess(
    (v) => (typeof v === 'string' ? v.toLowerCase() : v),
    z.nativeEnum(NOTIFICATION_PRIORITIES).optional()
  ),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const createNotificationSchema = z.object({
  recipient_id: z.string().min(1, 'Recipient ID is required'),
  category: z.string().default('system'),
  priority: z.nativeEnum(NOTIFICATION_PRIORITIES).default('normal'),
  title: z.string().min(1, 'Title is required'),
  body: z.string().min(1, 'Body is required'),
  action_url: z.string().nullable().optional(),
  resource_type: z.string().nullable().optional(),
  resource_id: z.string().nullable().optional(),
  data: z.record(z.any()).nullable().optional()
});

export const updatePreferencesSchema = z.object({
  enabled_categories: z.array(z.string()).optional(),
  min_priority: z.nativeEnum(NOTIFICATION_PRIORITIES).optional(),
  in_app_enabled: z.boolean().optional(),
  sound_enabled: z.boolean().optional(),
  quiet_hours_enabled: z.boolean().optional(),
  quiet_hours_start: z.string().regex(/^\d{2}:\d{2}$/, 'Format must be HH:MM').nullable().optional(),
  quiet_hours_end: z.string().regex(/^\d{2}:\d{2}$/, 'Format must be HH:MM').nullable().optional()
});
