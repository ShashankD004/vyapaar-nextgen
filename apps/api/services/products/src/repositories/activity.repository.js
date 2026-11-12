import { ProductActivity } from '../models/ProductActivity.js';

export class ActivityRepository {
  async listByProductAndOrg(productId, organizationId, { page = 1, limit = 30 } = {}) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 30));
    const offset = (safePage - 1) * safeLimit;

    const { count, rows } = await ProductActivity.findAndCountAll({
      where: {
        product_id: productId,
        organization_id: organizationId
      },
      order: [['created_at', 'DESC']],
      limit: safeLimit,
      offset
    });

    return {
      items: rows,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / safeLimit))
      }
    };
  }

  async create(data, options = {}) {
    return ProductActivity.create(data, options);
  }
}

export const activityRepository = new ActivityRepository();
