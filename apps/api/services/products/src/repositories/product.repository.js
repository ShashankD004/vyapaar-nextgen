import { Op, fn, col, where as seqWhere } from 'sequelize';
import { Product } from '../models/Product.js';
import { ProductCategory } from '../models/ProductCategory.js';
import { UnitOfMeasurement } from '../models/UnitOfMeasurement.js';
import { ProductTaxCategory } from '../models/ProductTaxCategory.js';

const SORT_ALLOWLIST = new Set([
  'name',
  'sku',
  'selling_price',
  'created_at',
  'updated_at'
]);

const DEFAULT_INCLUDES = [
  {
    model: ProductCategory,
    as: 'category',
    attributes: ['id', 'name', 'slug']
  },
  {
    model: ProductCategory,
    as: 'subcategory',
    attributes: ['id', 'name', 'slug']
  },
  {
    model: UnitOfMeasurement,
    as: 'unit',
    attributes: ['id', 'code', 'name', 'is_system']
  },
  {
    model: ProductTaxCategory,
    as: 'taxCategory',
    attributes: ['id', 'code', 'name', 'tax_rate', 'tax_type', 'is_system']
  }
];

export class ProductRepository {
  async findByIdAndOrg(id, organizationId, options = {}) {
    return Product.findOne({
      where: { id, organization_id: organizationId },
      include: options.includeRelations ? DEFAULT_INCLUDES : undefined,
      ...options
    });
  }

  async findBySkuAndOrg(sku, organizationId, options = {}) {
    return Product.findOne({
      where: {
        organization_id: organizationId,
        sku: String(sku).trim().toUpperCase()
      },
      ...options
    });
  }

  async findByNormalizedName(normalizedName, organizationId, excludeId = null, options = {}) {
    const where = {
      organization_id: organizationId,
      normalized_name: normalizedName
    };
    if (excludeId) {
      where.id = { [Op.ne]: excludeId };
    }
    return Product.findAll({
      where,
      ...options
    });
  }

  async searchDuplicates(organizationId, { sku, name, hsnSacCode, excludeId } = {}) {
    const conditions = [];

    if (sku) {
      conditions.push({ sku: String(sku).trim().toUpperCase() });
    }
    if (name) {
      const normalized = String(name).trim().toLowerCase();
      if (normalized) {
        conditions.push({ normalized_name: normalized });
        conditions.push(
          seqWhere(fn('LOWER', col('Product.name')), {
            [Op.like]: `%${normalized}%`
          })
        );
      }
    }
    if (hsnSacCode) {
      conditions.push({ hsn_sac_code: String(hsnSacCode).trim() });
    }

    if (conditions.length === 0) {
      return [];
    }

    const where = {
      organization_id: organizationId,
      [Op.or]: conditions
    };

    if (excludeId) {
      where.id = { [Op.ne]: excludeId };
    }

    return Product.findAll({
      where,
      limit: 10,
      include: DEFAULT_INCLUDES,
      order: [['updated_at', 'DESC']]
    });
  }

  async list(
    organizationId,
    {
      q,
      status,
      productType,
      categoryId,
      subcategoryId,
      taxCategoryId,
      unitId,
      trackInventory,
      includeArchived = false,
      page = 1,
      limit = 20,
      sortBy = 'created_at',
      sortOrder = 'DESC'
    } = {}
  ) {
    const where = { organization_id: organizationId };

    if (status) {
      where.status = status;
    } else if (!includeArchived) {
      where.status = 'active';
    }

    if (productType) {
      where.product_type = productType;
    }
    if (categoryId) {
      where.category_id = categoryId;
    }
    if (subcategoryId) {
      where.subcategory_id = subcategoryId;
    }
    if (taxCategoryId) {
      where.tax_category_id = taxCategoryId;
    }
    if (unitId) {
      where.unit_id = unitId;
    }
    if (trackInventory !== undefined) {
      where.track_inventory = trackInventory;
    }

    if (q && String(q).trim().length > 0) {
      const term = String(q).trim().toLowerCase();
      where[Op.or] = [
        seqWhere(fn('LOWER', col('Product.name')), { [Op.like]: `%${term}%` }),
        seqWhere(fn('LOWER', col('Product.sku')), { [Op.like]: `%${term}%` }),
        seqWhere(fn('LOWER', col('Product.hsn_sac_code')), { [Op.like]: `%${term}%` })
      ];
    }

    const safeSortBy = SORT_ALLOWLIST.has(sortBy) ? sortBy : 'created_at';
    const safeSortOrder = String(sortOrder).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
    const offset = (safePage - 1) * safeLimit;

    const { count, rows } = await Product.findAndCountAll({
      where,
      include: DEFAULT_INCLUDES,
      limit: safeLimit,
      offset,
      distinct: true,
      order: [[safeSortBy, safeSortOrder]]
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

  async listAllForExport(
    organizationId,
    {
      q,
      status,
      productType,
      categoryId,
      subcategoryId,
      taxCategoryId,
      unitId,
      trackInventory,
      includeArchived = false
    } = {}
  ) {
    const where = { organization_id: organizationId };

    if (status) {
      where.status = status;
    } else if (!includeArchived) {
      where.status = 'active';
    }

    if (productType) where.product_type = productType;
    if (categoryId) where.category_id = categoryId;
    if (subcategoryId) where.subcategory_id = subcategoryId;
    if (taxCategoryId) where.tax_category_id = taxCategoryId;
    if (unitId) where.unit_id = unitId;
    if (trackInventory !== undefined) where.track_inventory = trackInventory;

    if (q && String(q).trim().length > 0) {
      const term = String(q).trim().toLowerCase();
      where[Op.or] = [
        seqWhere(fn('LOWER', col('Product.name')), { [Op.like]: `%${term}%` }),
        seqWhere(fn('LOWER', col('Product.sku')), { [Op.like]: `%${term}%` }),
        seqWhere(fn('LOWER', col('Product.hsn_sac_code')), { [Op.like]: `%${term}%` })
      ];
    }

    return Product.findAll({
      where,
      include: DEFAULT_INCLUDES,
      order: [['created_at', 'ASC']],
      limit: 5000
    });
  }

  async create(data, options = {}) {
    return Product.create(data, options);
  }

  async update(product, data, options = {}) {
    return product.update(data, options);
  }

  async getStats(organizationId) {
    const [
      totalProducts,
      activeProducts,
      archivedProducts,
      goodsCount,
      servicesCount,
      activeCategoriesCount,
      uncategorizedCount,
      trackedInventoryCount,
      taxConfiguredCount
    ] = await Promise.all([
      Product.count({ where: { organization_id: organizationId } }),
      Product.count({ where: { organization_id: organizationId, status: 'active' } }),
      Product.count({ where: { organization_id: organizationId, status: 'archived' } }),
      Product.count({
        where: { organization_id: organizationId, status: 'active', product_type: 'good' }
      }),
      Product.count({
        where: { organization_id: organizationId, status: 'active', product_type: 'service' }
      }),
      ProductCategory.count({
        where: { organization_id: organizationId, status: 'active' }
      }),
      Product.count({
        where: { organization_id: organizationId, status: 'active', category_id: null }
      }),
      Product.count({
        where: { organization_id: organizationId, status: 'active', track_inventory: true }
      }),
      Product.count({
        where: {
          organization_id: organizationId,
          status: 'active',
          tax_category_id: { [Op.ne]: null }
        }
      })
    ]);

    return {
      totalProducts,
      activeProducts,
      archivedProducts,
      goodsCount,
      servicesCount,
      activeCategoriesCount,
      uncategorizedCount,
      trackedInventoryCount,
      taxConfiguredCount
    };
  }
}

export const productRepository = new ProductRepository();
