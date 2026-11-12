import { Op } from 'sequelize';
import { ProductCategory } from '../models/ProductCategory.js';
import { Product } from '../models/Product.js';

export class CategoryRepository {
  async findByIdAndOrg(id, organizationId, options = {}) {
    return ProductCategory.findOne({
      where: { id, organization_id: organizationId },
      ...options
    });
  }

  async findBySlug(slug, organizationId, options = {}) {
    return ProductCategory.findOne({
      where: { slug, organization_id: organizationId },
      ...options
    });
  }

  async listByOrg(organizationId, { status, parentId, includeArchived = false } = {}) {
    const where = { organization_id: organizationId };
    if (status) {
      where.status = status;
    } else if (!includeArchived) {
      where.status = 'active';
    }
    if (parentId !== undefined) {
      where.parent_id = parentId;
    }
    return ProductCategory.findAll({
      where,
      order: [['name', 'ASC']]
    });
  }

  async create(data, options = {}) {
    return ProductCategory.create(data, options);
  }

  async update(category, data, options = {}) {
    return category.update(data, options);
  }

  async countChildren(categoryId, organizationId, options = {}) {
    return ProductCategory.count({
      where: {
        parent_id: categoryId,
        organization_id: organizationId
      },
      ...options
    });
  }

  async countLinkedProducts(categoryId, organizationId, options = {}) {
    return Product.count({
      where: {
        organization_id: organizationId,
        [Op.or]: [{ category_id: categoryId }, { subcategory_id: categoryId }]
      },
      ...options
    });
  }

  async destroy(category, options = {}) {
    return category.destroy(options);
  }
}

export const categoryRepository = new CategoryRepository();
