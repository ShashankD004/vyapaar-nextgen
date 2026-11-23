import { ActivityRepository } from '../repositories/activity.repository.js';
import { CaseRepository } from '../repositories/case.repository.js';
import { ACTIVITY_CHANNELS, ACTIVITY_TYPES } from '../constants/collections.constants.js';

export class ActivityService {
  static async logActivity(organizationId, caseId, activityData, user = {}) {
    const {
      customerId,
      invoiceId,
      activityType = ACTIVITY_TYPES.INTERNAL_NOTE,
      channel = ACTIVITY_CHANNELS.SYSTEM,
      subject,
      description,
      outcome,
      activityAt
    } = activityData;

    const c = await CaseRepository.findById(caseId, organizationId);
    if (!c) {
      const err = new Error('Collection case not found');
      err.statusCode = 404;
      err.isOperational = true;
      throw err;
    }

    const activity = await ActivityRepository.createActivity({
      organization_id: organizationId,
      collection_case_id: caseId,
      customer_id: customerId || c.customer_id,
      invoice_id: invoiceId || c.invoice_id,
      activity_type: activityType,
      channel,
      subject,
      description,
      outcome: outcome || null,
      performed_by: user.id || user.sub,
      performed_by_name: user.name || user.email || 'Agent',
      activity_at: activityAt ? new Date(activityAt) : new Date()
    });

    await c.update({ last_activity_at: new Date() });

    return activity;
  }

  static async listActivities(organizationId, caseId) {
    const c = await CaseRepository.findById(caseId, organizationId);
    if (!c) {
      const err = new Error('Collection case not found');
      err.statusCode = 404;
      err.isOperational = true;
      throw err;
    }
    return ActivityRepository.listActivitiesForCase(organizationId, caseId);
  }
}
