import { PreferenceService } from '../services/preference.service.js';
import { RECORD_CONSENT_SCHEMA, REVOKE_CONSENT_SCHEMA } from '../validators/communications.validator.js';

export class PreferenceController {
  static async getCustomerPreferences(req, res, next) {
    try {
      const prefs = await PreferenceService.getCustomerPreferences(req.organizationId, req.params.customerId);
      return res.status(200).json({
        success: true,
        data: prefs
      });
    } catch (err) {
      next(err);
    }
  }

  static async recordConsent(req, res, next) {
    try {
      const parsed = RECORD_CONSENT_SCHEMA.parse(req.body);
      const pref = await PreferenceService.recordConsent(req.organizationId, req.params.customerId, parsed.channel, {
        category: parsed.communication_category,
        source: parsed.consent_source,
        reference: parsed.consent_reference,
        userId: req.user?.id
      });

      return res.status(200).json({
        success: true,
        message: 'Consent recorded successfully',
        data: pref
      });
    } catch (err) {
      next(err);
    }
  }

  static async revokeConsent(req, res, next) {
    try {
      const parsed = REVOKE_CONSENT_SCHEMA.parse(req.body);
      const pref = await PreferenceService.revokeConsent(req.organizationId, req.params.customerId, parsed.channel, {
        category: parsed.communication_category,
        reason: parsed.reason,
        userId: req.user?.id
      });

      return res.status(200).json({
        success: true,
        message: 'Consent revoked successfully',
        data: pref
      });
    } catch (err) {
      next(err);
    }
  }

  static async optOut(req, res, next) {
    try {
      const channel = req.body.channel;
      const category = req.body.communication_category || 'transactional';
      const pref = await PreferenceService.recordOptOut(req.organizationId, req.params.customerId, channel, category);

      return res.status(200).json({
        success: true,
        message: 'Customer opt-out recorded',
        data: pref
      });
    } catch (err) {
      next(err);
    }
  }
}
