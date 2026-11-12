import { CustomerActivity } from '../models/CustomerActivity.js';

export class ActivityRepository {
  async create(data, options = {}) {
    return CustomerActivity.create(data, options);
  }

  async listByCustomer(organizationId, customerId, { limit = 50, offset = 0 } = {}, options = {}) {
    const { count, rows } = await CustomerActivity.findAndCountAll({
      where: {
        organization_id: organizationId,
        customer_id: customerId
      },
      order: [['created_at', 'DESC']],
      limit,
      offset,
      transaction: options.transaction
    });

    return { total: count, activities: rows };
  }
}

export const activityRepository = new ActivityRepository();
