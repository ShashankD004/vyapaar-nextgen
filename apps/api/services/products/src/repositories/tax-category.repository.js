import { Op } from 'sequelize';
import { ProductTaxCategory } from '../models/ProductTaxCategory.js';

export class TaxCategoryRepository {
  async findAccessibleById(id, organizationId, options = {}) {
    return ProductTaxCategory.findOne({
      where: {
        id,
        [Op.or]: [
          { organization_id: organizationId },
          { organization_id: null, is_system: true }
        ]
      },
      ...options
    });
  }

  async findByCodeInScope(code, organizationId, options = {}) {
    return ProductTaxCategory.findOne({
      where: {
        code: String(code).trim().toUpperCase(),
        [Op.or]: [
          { organization_id: organizationId },
          { organization_id: null, is_system: true }
        ]
      },
      ...options
    });
  }

  async listAccessible(organizationId, { includeArchived = false } = {}) {
    const where = {
      [Op.or]: [
        { organization_id: organizationId },
        { organization_id: null, is_system: true }
      ]
    };
    if (!includeArchived) {
      where.status = 'active';
    }
    return ProductTaxCategory.findAll({
      where,
      order: [
        ['is_system', 'DESC'],
        ['tax_rate', 'ASC']
      ]
    });
  }

  async create(data, options = {}) {
    return ProductTaxCategory.create(data, options);
  }
}

export const taxCategoryRepository = new TaxCategoryRepository();
