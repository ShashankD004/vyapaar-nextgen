import { PreferenceRepository } from '../repositories/preference.repository.js';
import { ActivityRepository } from '../repositories/activity.repository.js';
import { CONSENT_STATUSES, CONSENT_SOURCES, COMMUNICATION_CATEGORIES, ACTIVITY_TYPES } from '../constants/communications.constants.js';

export class PreferenceService {
  /**
   * Checks whether customer has given valid consent for communication on the channel/category.
   * Transactional communication is allowed unless explicitly opted out.
   * Promotional communication strictly requires active GRANTED consent.
   */
  static async checkCanCommunicate(organizationId, customerId, channel, category = COMMUNICATION_CATEGORIES.TRANSACTIONAL) {
    if (!customerId) {
      // Direct recipient without customer ID (internal or ad-hoc) - allow transactional
      return { allowed: true, reason: 'Ad-hoc/internal recipient' };
    }

    const pref = await PreferenceRepository.findPreference(organizationId, customerId, channel, category);

    if (!pref) {
      // Transactional defaults to allowed unless opted out
      if (category === COMMUNICATION_CATEGORIES.TRANSACTIONAL) {
        return { allowed: true, reason: 'Default transactional allowance' };
      }
      return { allowed: false, reason: 'Promotional communication requires explicit consent' };
    }

    if (pref.preference_status === 'opted_out') {
      return { allowed: false, reason: `Customer has opted out of ${channel} for ${category} messages` };
    }

    if (pref.consent_status === CONSENT_STATUSES.REVOKED) {
      return { allowed: false, reason: `Consent has been revoked for ${channel}` };
    }

    if (category === COMMUNICATION_CATEGORIES.PROMOTIONAL && pref.consent_status !== CONSENT_STATUSES.GRANTED) {
      return { allowed: false, reason: 'Promotional communications require explicit granted consent' };
    }

    return { allowed: true, reason: 'Consent and preference verified' };
  }

  static async recordConsent(organizationId, customerId, channel, options = {}) {
    const {
      category = COMMUNICATION_CATEGORIES.TRANSACTIONAL,
      source = CONSENT_SOURCES.ONBOARDING,
      reference = null,
      userId = null
    } = options;

    const pref = await PreferenceRepository.upsertPreference(organizationId, customerId, channel, {
      communication_category: category,
      preference_status: 'opted_in',
      consent_status: CONSENT_STATUSES.GRANTED,
      consent_source: source,
      consent_reference: reference,
      consent_recorded_at: new Date(),
      consent_revoked_at: null
    });

    await ActivityRepository.log({
      organization_id: organizationId,
      customer_id: customerId,
      activity_type: ACTIVITY_TYPES.CONSENT_RECORDED,
      title: 'Consent Recorded',
      description: `Consent granted for channel ${channel} (${category}) via ${source}`,
      actor_id: userId,
      metadata: { channel, category, source, reference }
    });

    return pref;
  }

  static async revokeConsent(organizationId, customerId, channel, options = {}) {
    const {
      category = COMMUNICATION_CATEGORIES.TRANSACTIONAL,
      userId = null,
      reason = 'Customer requested revocation'
    } = options;

    const pref = await PreferenceRepository.upsertPreference(organizationId, customerId, channel, {
      communication_category: category,
      preference_status: 'opted_out',
      consent_status: CONSENT_STATUSES.REVOKED,
      consent_revoked_at: new Date()
    });

    await ActivityRepository.log({
      organization_id: organizationId,
      customer_id: customerId,
      activity_type: ACTIVITY_TYPES.CONSENT_REVOKED,
      title: 'Consent Revoked',
      description: `Consent revoked for channel ${channel} (${category}): ${reason}`,
      actor_id: userId,
      metadata: { channel, category, reason }
    });

    return pref;
  }

  static async recordOptOut(organizationId, customerId, channel, category = COMMUNICATION_CATEGORIES.TRANSACTIONAL) {
    return this.revokeConsent(organizationId, customerId, channel, {
      category,
      reason: 'Explicit opt-out received'
    });
  }

  static async getCustomerPreferences(organizationId, customerId) {
    return PreferenceRepository.listByCustomer(organizationId, customerId);
  }
}
