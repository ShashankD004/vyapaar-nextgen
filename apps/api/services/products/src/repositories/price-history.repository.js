import { ProductPriceHistory } from '../models/ProductPriceHistory.js';

export class PriceHistoryRepository {
  async listByProductAndOrg(productId, organizationId, { page = 1, limit = 25 } = {}) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 25));
    const offset = (safePage - 1) * safeLimit;

    const { count, rows } = await ProductPriceHistory.findAndCountAll({
      where: {
        product_id: productId,
        organization_id: organizationId
      },
      order: [
        ['changed_at', 'DESC'],
        ['created_at', 'DESC']
      ],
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
    return ProductPriceHistory.create(data, options);
  }
}

export const priceHistoryRepository = new PriceHistoryRepository();
