import { CollectionActivity } from '../models/index.js';

export class ActivityRepository {
  static async createActivity(activityData, options = {}) {
    return CollectionActivity.create(activityData, options);
  }

  static async listActivitiesForCase(organizationId, caseId, options = {}) {
    return CollectionActivity.findAll({
      where: { organization_id: organizationId, collection_case_id: caseId },
      order: [['activity_at', 'DESC']],
      ...options
    });
  }
}
