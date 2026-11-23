import { PreferencesService } from '../services/preferences.service.js';
import { updatePreferencesSchema } from '../validators/notifications.validator.js';

export class PreferencesController {
  static async getPreferences(req, res, next) {
    try {
      const prefs = await PreferencesService.getPreferences(req.organizationId, req.user.id);
      res.json({
        success: true,
        data: prefs
      });
    } catch (err) {
      next(err);
    }
  }

  static async updatePreferences(req, res, next) {
    try {
      const validated = updatePreferencesSchema.parse(req.body);
      const prefs = await PreferencesService.updatePreferences(
        req.organizationId,
        req.user.id,
        validated
      );
      res.json({
        success: true,
        data: prefs
      });
    } catch (err) {
      next(err);
    }
  }
}
