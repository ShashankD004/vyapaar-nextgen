import crypto from 'node:crypto';
import { NotificationPreference } from '../models/index.js';
import { DEFAULT_ENABLED_CATEGORIES } from '../constants/notifications.constants.js';

export class PreferencesService {
  /**
   * Gets notification preferences for user, creating defaults if not yet present.
   */
  static async getPreferences(organizationId, userId) {
    let pref = await NotificationPreference.findOne({
      where: {
        organization_id: organizationId,
        user_id: userId
      }
    });

    if (!pref) {
      pref = await NotificationPreference.create({
        id: crypto.randomUUID(),
        organization_id: organizationId,
        user_id: userId,
        enabled_categories: [...DEFAULT_ENABLED_CATEGORIES],
        min_priority: 'low',
        in_app_enabled: true,
        sound_enabled: false,
        quiet_hours_enabled: false,
        quiet_hours_start: '22:00',
        quiet_hours_end: '07:00'
      });
    }

    return pref;
  }

  /**
   * Updates notification preferences for user.
   */
  static async updatePreferences(organizationId, userId, updateData) {
    let pref = await NotificationPreference.findOne({
      where: {
        organization_id: organizationId,
        user_id: userId
      }
    });

    if (!pref) {
      pref = await NotificationPreference.create({
        id: crypto.randomUUID(),
        organization_id: organizationId,
        user_id: userId,
        enabled_categories: updateData.enabled_categories || [...DEFAULT_ENABLED_CATEGORIES],
        min_priority: updateData.min_priority || 'low',
        in_app_enabled: updateData.in_app_enabled !== undefined ? updateData.in_app_enabled : true,
        sound_enabled: updateData.sound_enabled !== undefined ? updateData.sound_enabled : false,
        quiet_hours_enabled: updateData.quiet_hours_enabled !== undefined ? updateData.quiet_hours_enabled : false,
        quiet_hours_start: updateData.quiet_hours_start || '22:00',
        quiet_hours_end: updateData.quiet_hours_end || '07:00'
      });
      return pref;
    }

    await pref.update(updateData);
    return pref;
  }
}
