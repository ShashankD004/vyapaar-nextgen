import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError
} from '@vyapaar/shared';
import { sequelize } from '../config/database.js';
import { ACTIVITY_TYPES, PRODUCT_STATUSES } from '../constants/product.constants.js';
import { PRODUCT_EVENT_TYPES } from '../events/product.events.js';
import { productPublisher } from '../events/product.publisher.js';
import { activityRepository } from '../repositories/activity.repository.js';
import { categoryRepository } from '../repositories/category.repository.js';
import { priceHistoryRepository } from '../repositories/price-history.repository.js';
import { productRepository } from '../repositories/product.repository.js';
import { taxCategoryRepository } from '../repositories/tax-category.repository.js';
import { unitRepository } from '../repositories/unit.repository.js';
import { duplicateDetectionService } from './duplicate-detection.service.js';
import { skuService } from './sku.service.js';

function formatMoney(val) {
  if (val === null || val === undefined) return null;
  const num = typeof val === 'string' ? Number.parseFloat(val) : Number(val);
  if (!Number.isFinite(num)) return null;
  return num.toFixed(2);
}

function moneyEquals(a, b) {
  return formatMoney(a) === formatMoney(b);
}

function toSlug(name) {
  return String(name)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 150) || 'category';
}

function escapeCsvCell(val) {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeProduct(product, { canReadCost = false } = {}) {
  if (!product) return null;
  const plain = typeof product.toJSON === 'function' ? product.toJSON() : { ...product };
  plain.selling_price = formatMoney(plain.selling_price) || '0.00';
  plain.track_inventory = Boolean(plain.track_inventory);
  plain.reorder_level = plain.reorder_level !== null && plain.reorder_level !== undefined
    ? Number(plain.reorder_level)
    : null;

  if (canReadCost) {
    plain.purchase_cost = plain.purchase_cost !== null && plain.purchase_cost !== undefined
      ? formatMoney(plain.purchase_cost)
      : null;
  } else {
    delete plain.purchase_cost;
  }

  return plain;
}

export function serializePriceHistory(entry, { canReadCost = false } = {}) {
  if (!entry) return null;
  const plain = typeof entry.toJSON === 'function' ? entry.toJSON() : { ...entry };
  plain.previous_selling_price = formatMoney(plain.previous_selling_price);
  plain.new_selling_price = formatMoney(plain.new_selling_price);

  if (canReadCost) {
    plain.previous_purchase_cost = formatMoney(plain.previous_purchase_cost);
    plain.new_purchase_cost = formatMoney(plain.new_purchase_cost);
  } else {
    delete plain.previous_purchase_cost;
    delete plain.new_purchase_cost;
  }

  return plain;
}

export class ProductService {
  async #validateProductReferences(
    organizationId,
    { categoryId, subcategoryId, unitId, taxCategoryId },
    transaction
  ) {
    if (categoryId) {
      const cat = await categoryRepository.findByIdAndOrg(categoryId, organizationId, { transaction });
      if (!cat) {
        throw new BadRequestError('Referenced category does not exist in this organization');
      }
    }

    if (subcategoryId) {
      const sub = await categoryRepository.findByIdAndOrg(subcategoryId, organizationId, {
        transaction
      });
      if (!sub) {
        throw new BadRequestError('Referenced subcategory does not exist in this organization');
      }
      if (categoryId && sub.parent_id && sub.parent_id !== categoryId) {
        throw new BadRequestError('Subcategory does not belong to the specified parent category');
      }
    }

    if (unitId) {
      const unit = await unitRepository.findAccessibleById(unitId, organizationId, { transaction });
      if (!unit) {
        throw new BadRequestError('Referenced unit of measurement is invalid or inaccessible');
      }
    }

    if (taxCategoryId) {
      const taxCat = await taxCategoryRepository.findAccessibleById(taxCategoryId, organizationId, {
        transaction
      });
      if (!taxCat) {
        throw new BadRequestError('Referenced tax category is invalid or inaccessible');
      }
    }
  }

  async createProduct(
    organizationId,
    payload,
    actorId,
    { correlationId, canUpdateCost = false, canReadCost = false } = {}
  ) {
    if (payload.purchaseCost !== undefined && payload.purchaseCost !== null && !canUpdateCost) {
      throw new ForbiddenError("Forbidden: Missing required permission 'products.cost.update'");
    }

    const result = await sequelize.transaction(async (transaction) => {
      await this.#validateProductReferences(organizationId, payload, transaction);

      const sku = await skuService.resolveSku(organizationId, payload.sku, { transaction });

      const product = await productRepository.create(
        {
          organization_id: organizationId,
          sku,
          name: payload.name,
          normalized_name: payload.name.trim().toLowerCase(),
          product_type: payload.productType || 'good',
          description: payload.description || null,
          category_id: payload.categoryId || null,
          subcategory_id: payload.subcategoryId || null,
          unit_id: payload.unitId || null,
          tax_category_id: payload.taxCategoryId || null,
          hsn_sac_code: payload.hsnSacCode || null,
          selling_price: payload.sellingPrice,
          purchase_cost: payload.purchaseCost !== undefined ? payload.purchaseCost : null,
          currency: payload.currency || 'INR',
          is_tax_inclusive: Boolean(payload.isTaxInclusive),
          track_inventory: Boolean(payload.trackInventory),
          reorder_level: payload.reorderLevel !== undefined ? payload.reorderLevel : null,
          status: PRODUCT_STATUSES.ACTIVE,
          metadata: payload.metadata || null,
          created_by: actorId || null,
          updated_by: actorId || null
        },
        { transaction }
      );

      await priceHistoryRepository.create(
        {
          organization_id: organizationId,
          product_id: product.id,
          previous_selling_price: null,
          new_selling_price: product.selling_price,
          previous_purchase_cost: null,
          new_purchase_cost: product.purchase_cost,
          currency: product.currency,
          change_reason: 'Initial catalog price',
          changed_by: actorId || null,
          changed_at: new Date()
        },
        { transaction }
      );

      await activityRepository.create(
        {
          organization_id: organizationId,
          product_id: product.id,
          activity_type: ACTIVITY_TYPES.PRODUCT_CREATED,
          title: 'Product created',
          description: `Created ${product.product_type} SKU ${product.sku} (${product.name})`,
          metadata: {
            sku: product.sku,
            productType: product.product_type,
            sellingPrice: formatMoney(product.selling_price),
            currency: product.currency
          },
          performed_by: actorId || null
        },
        { transaction }
      );

      await productPublisher.publish({
        type: PRODUCT_EVENT_TYPES.PRODUCT_CREATED,
        aggregateType: 'product',
        aggregateId: product.id,
        organizationId,
        actorId,
        correlationId,
        transaction,
        data: {
          id: product.id,
          organization_id: organizationId,
          sku: product.sku,
          name: product.name,
          product_type: product.product_type,
          category_id: product.category_id,
          unit_id: product.unit_id,
          tax_category_id: product.tax_category_id,
          hsn_sac_code: product.hsn_sac_code,
          selling_price: formatMoney(product.selling_price),
          currency: product.currency,
          status: product.status
        }
      });

      return productRepository.findByIdAndOrg(product.id, organizationId, {
        includeRelations: true,
        transaction
      });
    });

    return serializeProduct(result, { canReadCost });
  }

  async listProducts(organizationId, query, { canReadCost = false } = {}) {
    const result = await productRepository.list(organizationId, query);
    return {
      items: result.items.map((item) => serializeProduct(item, { canReadCost })),
      pagination: result.pagination
    };
  }

  async getProductById(organizationId, productId, { canReadCost = false } = {}) {
    const product = await productRepository.findByIdAndOrg(productId, organizationId, {
      includeRelations: true
    });
    if (!product) {
      throw new NotFoundError('Product not found');
    }
    return serializeProduct(product, { canReadCost });
  }

  async updateProduct(
    organizationId,
    productId,
    payload,
    actorId,
    { correlationId, canUpdatePrice = false, canUpdateCost = false, canReadCost = false } = {}
  ) {
    const updatedProduct = await sequelize.transaction(async (transaction) => {
      const existing = await productRepository.findByIdAndOrg(productId, organizationId, {
        transaction
      });
      if (!existing) {
        throw new NotFoundError('Product not found');
      }

      const sellingPriceChanged =
        payload.sellingPrice !== undefined &&
        !moneyEquals(payload.sellingPrice, existing.selling_price);
      const purchaseCostChanged =
        payload.purchaseCost !== undefined &&
        !moneyEquals(payload.purchaseCost, existing.purchase_cost);

      if (sellingPriceChanged && !canUpdatePrice) {
        throw new ForbiddenError("Forbidden: Missing required permission 'products.price.update'");
      }
      if (purchaseCostChanged && !canUpdateCost) {
        throw new ForbiddenError("Forbidden: Missing required permission 'products.cost.update'");
      }

      if (payload.sku && payload.sku !== existing.sku) {
        const conflict = await productRepository.findBySkuAndOrg(payload.sku, organizationId, {
          transaction
        });
        if (conflict && conflict.id !== existing.id) {
          throw new ConflictError(`A product with SKU '${payload.sku}' already exists`);
        }
      }

      await this.#validateProductReferences(organizationId, payload, transaction);

      const previousSelling = formatMoney(existing.selling_price);
      const previousCost = formatMoney(existing.purchase_cost);
      const previousCategoryId = existing.category_id;

      const updateFields = {
        updated_by: actorId || null
      };
      if (payload.name !== undefined) {
        updateFields.name = payload.name;
        updateFields.normalized_name = payload.name.trim().toLowerCase();
      }
      if (payload.sku !== undefined) updateFields.sku = payload.sku;
      if (payload.productType !== undefined) updateFields.product_type = payload.productType;
      if (payload.description !== undefined) updateFields.description = payload.description;
      if (payload.categoryId !== undefined) updateFields.category_id = payload.categoryId;
      if (payload.subcategoryId !== undefined) updateFields.subcategory_id = payload.subcategoryId;
      if (payload.unitId !== undefined) updateFields.unit_id = payload.unitId;
      if (payload.taxCategoryId !== undefined) updateFields.tax_category_id = payload.taxCategoryId;
      if (payload.hsnSacCode !== undefined) updateFields.hsn_sac_code = payload.hsnSacCode;
      if (payload.sellingPrice !== undefined) updateFields.selling_price = payload.sellingPrice;
      if (payload.purchaseCost !== undefined) updateFields.purchase_cost = payload.purchaseCost;
      if (payload.currency !== undefined) updateFields.currency = payload.currency;
      if (payload.isTaxInclusive !== undefined) updateFields.is_tax_inclusive = payload.isTaxInclusive;
      if (payload.trackInventory !== undefined) updateFields.track_inventory = Boolean(payload.trackInventory);
      if (payload.reorderLevel !== undefined) updateFields.reorder_level = payload.reorderLevel;
      if (payload.metadata !== undefined) updateFields.metadata = payload.metadata;

      await productRepository.update(existing, updateFields, { transaction });

      if (sellingPriceChanged || purchaseCostChanged) {
        await priceHistoryRepository.create(
          {
            organization_id: organizationId,
            product_id: existing.id,
            previous_selling_price: previousSelling,
            new_selling_price: formatMoney(existing.selling_price),
            previous_purchase_cost: previousCost,
            new_purchase_cost: formatMoney(existing.purchase_cost),
            currency: existing.currency,
            change_reason: payload.priceChangeReason || 'Catalog price update',
            changed_by: actorId || null,
            changed_at: new Date()
          },
          { transaction }
        );

        await activityRepository.create(
          {
            organization_id: organizationId,
            product_id: existing.id,
            activity_type: ACTIVITY_TYPES.PRODUCT_PRICE_CHANGED,
            title: 'Pricing updated',
            description: sellingPriceChanged
              ? `Selling price updated from ${previousSelling} to ${formatMoney(existing.selling_price)} ${existing.currency}`
              : 'Purchase cost updated',
            metadata: {
              previousSellingPrice: previousSelling,
              newSellingPrice: formatMoney(existing.selling_price),
              reason: payload.priceChangeReason || null
            },
            performed_by: actorId || null
          },
          { transaction }
        );

        await productPublisher.publish({
          type: PRODUCT_EVENT_TYPES.PRODUCT_PRICE_CHANGED,
          aggregateType: 'product',
          aggregateId: existing.id,
          organizationId,
          actorId,
          correlationId,
          transaction,
          data: {
            id: existing.id,
            sku: existing.sku,
            previous_selling_price: previousSelling,
            new_selling_price: formatMoney(existing.selling_price),
            currency: existing.currency,
            reason: payload.priceChangeReason || null
          }
        });
      }

      if (payload.categoryId !== undefined && payload.categoryId !== previousCategoryId) {
        await activityRepository.create(
          {
            organization_id: organizationId,
            product_id: existing.id,
            activity_type: ACTIVITY_TYPES.PRODUCT_CATEGORY_CHANGED,
            title: 'Category changed',
            description: 'Product category assignment updated',
            metadata: {
              previousCategoryId,
              newCategoryId: payload.categoryId
            },
            performed_by: actorId || null
          },
          { transaction }
        );
      }

      const nonPriceUpdated = Object.keys(payload).some(
        (key) => key !== 'sellingPrice' && key !== 'purchaseCost' && key !== 'priceChangeReason'
      );

      if (nonPriceUpdated) {
        await activityRepository.create(
          {
            organization_id: organizationId,
            product_id: existing.id,
            activity_type: ACTIVITY_TYPES.PRODUCT_UPDATED,
            title: 'Product details updated',
            description: `Updated catalog metadata for ${existing.name}`,
            metadata: { updatedFields: Object.keys(payload) },
            performed_by: actorId || null
          },
          { transaction }
        );
      }

      await productPublisher.publish({
        type: PRODUCT_EVENT_TYPES.PRODUCT_UPDATED,
        aggregateType: 'product',
        aggregateId: existing.id,
        organizationId,
        actorId,
        correlationId,
        transaction,
        data: {
          id: existing.id,
          organization_id: organizationId,
          sku: existing.sku,
          name: existing.name,
          product_type: existing.product_type,
          selling_price: formatMoney(existing.selling_price),
          currency: existing.currency,
          status: existing.status
        }
      });

      return productRepository.findByIdAndOrg(existing.id, organizationId, {
        includeRelations: true,
        transaction
      });
    });

    return serializeProduct(updatedProduct, { canReadCost });
  }

  async archiveProduct(
    organizationId,
    productId,
    actorId,
    { correlationId, canReadCost = false } = {}
  ) {
    const updated = await sequelize.transaction(async (transaction) => {
      const product = await productRepository.findByIdAndOrg(productId, organizationId, {
        transaction
      });
      if (!product) {
        throw new NotFoundError('Product not found');
      }
      if (product.status === PRODUCT_STATUSES.ARCHIVED) {
        throw new ConflictError('Product is already archived');
      }

      await productRepository.update(
        product,
        {
          status: PRODUCT_STATUSES.ARCHIVED,
          archived_at: new Date(),
          archived_by: actorId || null,
          updated_by: actorId || null
        },
        { transaction }
      );

      await activityRepository.create(
        {
          organization_id: organizationId,
          product_id: product.id,
          activity_type: ACTIVITY_TYPES.PRODUCT_ARCHIVED,
          title: 'Product archived',
          description: `Archived product ${product.sku} (${product.name})`,
          performed_by: actorId || null
        },
        { transaction }
      );

      await productPublisher.publish({
        type: PRODUCT_EVENT_TYPES.PRODUCT_ARCHIVED,
        aggregateType: 'product',
        aggregateId: product.id,
        organizationId,
        actorId,
        correlationId,
        transaction,
        data: {
          id: product.id,
          organization_id: organizationId,
          sku: product.sku,
          status: PRODUCT_STATUSES.ARCHIVED
        }
      });

      return productRepository.findByIdAndOrg(product.id, organizationId, {
        includeRelations: true,
        transaction
      });
    });

    return serializeProduct(updated, { canReadCost });
  }

  async restoreProduct(
    organizationId,
    productId,
    actorId,
    { correlationId, canReadCost = false } = {}
  ) {
    const updated = await sequelize.transaction(async (transaction) => {
      const product = await productRepository.findByIdAndOrg(productId, organizationId, {
        transaction
      });
      if (!product) {
        throw new NotFoundError('Product not found');
      }
      if (product.status === PRODUCT_STATUSES.ACTIVE) {
        throw new ConflictError('Product is already active');
      }

      await productRepository.update(
        product,
        {
          status: PRODUCT_STATUSES.ACTIVE,
          archived_at: null,
          archived_by: null,
          updated_by: actorId || null
        },
        { transaction }
      );

      await activityRepository.create(
        {
          organization_id: organizationId,
          product_id: product.id,
          activity_type: ACTIVITY_TYPES.PRODUCT_RESTORED,
          title: 'Product restored',
          description: `Restored product ${product.sku} (${product.name}) to active catalog`,
          performed_by: actorId || null
        },
        { transaction }
      );

      await productPublisher.publish({
        type: PRODUCT_EVENT_TYPES.PRODUCT_RESTORED,
        aggregateType: 'product',
        aggregateId: product.id,
        organizationId,
        actorId,
        correlationId,
        transaction,
        data: {
          id: product.id,
          organization_id: organizationId,
          sku: product.sku,
          status: PRODUCT_STATUSES.ACTIVE
        }
      });

      return productRepository.findByIdAndOrg(product.id, organizationId, {
        includeRelations: true,
        transaction
      });
    });

    return serializeProduct(updated, { canReadCost });
  }

  async checkDuplicates(organizationId, query) {
    return duplicateDetectionService.checkDuplicates(organizationId, query);
  }

  async getPriceHistory(organizationId, productId, query, { canReadCost = false } = {}) {
    const product = await productRepository.findByIdAndOrg(productId, organizationId);
    if (!product) {
      throw new NotFoundError('Product not found');
    }
    const result = await priceHistoryRepository.listByProductAndOrg(productId, organizationId, query);
    return {
      items: result.items.map((item) => serializePriceHistory(item, { canReadCost })),
      pagination: result.pagination
    };
  }

  async getActivityTimeline(organizationId, productId, query) {
    const product = await productRepository.findByIdAndOrg(productId, organizationId);
    if (!product) {
      throw new NotFoundError('Product not found');
    }
    return activityRepository.listByProductAndOrg(productId, organizationId, query);
  }

  async getDashboardStats(organizationId) {
    return productRepository.getStats(organizationId);
  }

  async bulkCreateProducts(
    organizationId,
    items,
    actorId,
    { correlationId, canUpdateCost = false, canReadCost = false } = {}
  ) {
    const created = [];
    const skipped = [];
    const errors = [];

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      try {
        if (item.sku) {
          const existing = await productRepository.findBySkuAndOrg(item.sku, organizationId);
          if (existing) {
            skipped.push({
              index: i,
              sku: existing.sku,
              reason: 'SKU already exists in organization'
            });
            continue;
          }
        }
        const product = await this.createProduct(organizationId, item, actorId, {
          correlationId,
          canUpdateCost,
          canReadCost
        });
        created.push(product);
      } catch (err) {
        errors.push({
          index: i,
          name: item.name,
          sku: item.sku || null,
          error: err.message
        });
      }
    }

    return {
      createdCount: created.length,
      skippedCount: skipped.length,
      errorCount: errors.length,
      created,
      skipped,
      errors
    };
  }

  async importPreview(organizationId, items) {
    const rows = [];
    const seenBatchSkus = new Set();
    let validCount = 0;
    let invalidCount = 0;
    let duplicateCount = 0;

    for (let i = 0; i < items.length; i += 1) {
      const raw = items[i];
      const errors = [];
      const rowNum = i + 1;

      const name = raw.name ? String(raw.name).trim() : '';
      if (!name) {
        errors.push('Product name is required');
      }

      const rawSku = raw.sku ? String(raw.sku).trim().toUpperCase() : null;
      let isDuplicate = false;
      let existing = null;

      if (rawSku) {
        if (!/^[A-Za-z0-9._-]+$/.test(rawSku)) {
          errors.push('SKU contains invalid characters');
        } else if (seenBatchSkus.has(rawSku)) {
          isDuplicate = true;
          duplicateCount += 1;
        } else {
          seenBatchSkus.add(rawSku);
          existing = await productRepository.findBySkuAndOrg(rawSku, organizationId);
          if (existing) {
            isDuplicate = true;
            duplicateCount += 1;
          }
        }
      }

      const sellingPrice = raw.sellingPrice ?? raw.selling_price;
      if (sellingPrice === undefined || sellingPrice === null || sellingPrice === '') {
        errors.push('Selling price is required');
      } else {
        const num = Number(sellingPrice);
        if (!Number.isFinite(num) || num < 0) {
          errors.push('Selling price must be a non-negative number');
        }
      }

      const productType = (raw.productType || raw.product_type || 'good').toLowerCase();
      if (!['good', 'service'].includes(productType)) {
        errors.push("Product type must be 'good' or 'service'");
      }

      const valid = errors.length === 0;
      if (valid) {
        validCount += 1;
      } else {
        invalidCount += 1;
      }

      rows.push({
        rowNumber: rowNum,
        valid,
        sku: rawSku || 'AUTO-GENERATE',
        name: name || 'Untitled',
        productType,
        sellingPrice:
          sellingPrice !== undefined && sellingPrice !== null && sellingPrice !== ''
            ? formatMoney(sellingPrice)
            : null,
        isDuplicate,
        existingId: existing ? existing.id : null,
        errors
      });
    }

    return {
      totalRows: items.length,
      validCount,
      invalidCount,
      duplicateCount,
      rows
    };
  }

  async importExecute(
    organizationId,
    items,
    duplicateStrategy = 'reject_duplicates',
    actorId,
    { correlationId, canUpdateCost = false, canReadCost = false } = {}
  ) {
    const preview = await this.importPreview(organizationId, items);

    if (duplicateStrategy === 'reject_duplicates' && preview.duplicateCount > 0) {
      const duplicateSkus = preview.rows.filter((r) => r.isDuplicate).map((r) => r.sku);
      throw new ConflictError(
        `Import rejected: Duplicate SKUs detected (${duplicateSkus.slice(0, 5).join(', ')}) with strategy 'reject_duplicates'`
      );
    }

    const created = [];
    const updated = [];
    const skipped = [];
    const errors = [];

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      const previewRow = preview.rows[i];
      const rowNum = i + 1;

      if (!previewRow.valid && !previewRow.isDuplicate) {
        errors.push({
          rowNumber: rowNum,
          sku: previewRow.sku,
          name: previewRow.name,
          error: previewRow.errors.join('; ')
        });
        continue;
      }

      const sku = item.sku ? String(item.sku).trim().toUpperCase() : null;

      try {
        if (sku) {
          const existing = await productRepository.findBySkuAndOrg(sku, organizationId);
          if (existing) {
            if (duplicateStrategy === 'skip_existing') {
              skipped.push({
                rowNumber: rowNum,
                sku: existing.sku,
                name: existing.name,
                reason: 'SKU already exists (skipped by policy)'
              });
              continue;
            } else if (duplicateStrategy === 'update_existing') {
              const updatedItem = await this.updateProduct(
                organizationId,
                existing.id,
                {
                  name: item.name,
                  description: item.description,
                  productType: item.productType || item.product_type,
                  categoryId: item.categoryId || item.category_id,
                  subcategoryId: item.subcategoryId || item.subcategory_id,
                  unitId: item.unitId || item.unit_id,
                  taxCategoryId: item.taxCategoryId || item.tax_category_id,
                  hsnSacCode: item.hsnSacCode || item.hsn_sac_code,
                  sellingPrice: item.sellingPrice ?? item.selling_price,
                  purchaseCost: item.purchaseCost ?? item.purchase_cost,
                  currency: item.currency || 'INR',
                  isTaxInclusive: item.isTaxInclusive ?? item.is_tax_inclusive,
                  trackInventory: item.trackInventory ?? item.track_inventory,
                  reorderLevel: item.reorderLevel ?? item.reorder_level,
                  priceChangeReason: item.priceChangeReason || 'Catalog bulk import update'
                },
                actorId,
                {
                  correlationId,
                  canUpdatePrice: true,
                  canUpdateCost,
                  canReadCost
                }
              );
              updated.push(updatedItem);
              continue;
            }
          }
        }

        const createdItem = await this.createProduct(
          organizationId,
          {
            name: item.name,
            sku: sku || undefined,
            productType: item.productType || item.product_type || 'good',
            description: item.description || null,
            categoryId: item.categoryId || item.category_id || null,
            subcategoryId: item.subcategoryId || item.subcategory_id || null,
            unitId: item.unitId || item.unit_id || null,
            taxCategoryId: item.taxCategoryId || item.tax_category_id || null,
            hsnSacCode: item.hsnSacCode || item.hsn_sac_code || null,
            sellingPrice: item.sellingPrice ?? item.selling_price,
            purchaseCost: item.purchaseCost ?? item.purchase_cost,
            currency: item.currency || 'INR',
            isTaxInclusive: Boolean(item.isTaxInclusive ?? item.is_tax_inclusive),
            trackInventory: Boolean(item.trackInventory ?? item.track_inventory),
            reorderLevel: item.reorderLevel ?? item.reorder_level ?? null
          },
          actorId,
          { correlationId, canUpdateCost, canReadCost }
        );
        created.push(createdItem);
      } catch (err) {
        errors.push({
          rowNumber: rowNum,
          sku: item.sku || null,
          name: item.name || 'Unknown',
          error: err.message
        });
      }
    }

    await productPublisher.publish({
      type: PRODUCT_EVENT_TYPES.PRODUCT_IMPORT_COMPLETED,
      aggregateType: 'product_catalog',
      aggregateId: organizationId,
      organizationId,
      actorId,
      correlationId,
      data: {
        organization_id: organizationId,
        strategy: duplicateStrategy,
        total_rows: items.length,
        created_count: created.length,
        updated_count: updated.length,
        skipped_count: skipped.length,
        error_count: errors.length
      }
    });

    return {
      totalRows: items.length,
      importedCount: created.length,
      updatedCount: updated.length,
      skippedCount: skipped.length,
      errorCount: errors.length,
      created,
      updated,
      skipped,
      errors
    };
  }

  async exportProducts(
    organizationId,
    query,
    format = 'json',
    actorId,
    { correlationId, canReadCost = false } = {}
  ) {
    const products = await productRepository.listAllForExport(organizationId, query);

    await productPublisher.publish({
      type: PRODUCT_EVENT_TYPES.PRODUCT_EXPORTED,
      aggregateType: 'product_catalog',
      aggregateId: organizationId,
      organizationId,
      actorId,
      correlationId,
      data: {
        organization_id: organizationId,
        format,
        item_count: products.length
      }
    });

    if (format === 'csv') {
      const headers = [
        'ID',
        'SKU',
        'Name',
        'Product Type',
        'Category',
        'Subcategory',
        'Unit',
        'Tax Slab',
        'Tax Rate %',
        'HSN/SAC',
        'Selling Price',
        'Purchase Cost',
        'Currency',
        'Tax Inclusive',
        'Track Inventory',
        'Reorder Level',
        'Status',
        'Created At'
      ];

      const rows = products.map((p) => {
        const plain = p.toJSON ? p.toJSON() : p;
        const categoryName = p.category ? p.category.name : '';
        const subcategoryName = p.subcategory ? p.subcategory.name : '';
        const unitCode = p.unit ? p.unit.code : '';
        const taxName = p.taxCategory ? p.taxCategory.name : '';
        const taxRate = p.taxCategory ? p.taxCategory.tax_rate : '';
        const costStr = canReadCost
          ? plain.purchase_cost !== null && plain.purchase_cost !== undefined
            ? formatMoney(plain.purchase_cost)
            : ''
          : 'REDACTED';

        return [
          escapeCsvCell(plain.id),
          escapeCsvCell(plain.sku),
          escapeCsvCell(plain.name),
          escapeCsvCell(plain.product_type),
          escapeCsvCell(categoryName),
          escapeCsvCell(subcategoryName),
          escapeCsvCell(unitCode),
          escapeCsvCell(taxName),
          escapeCsvCell(taxRate),
          escapeCsvCell(plain.hsn_sac_code || ''),
          escapeCsvCell(formatMoney(plain.selling_price)),
          escapeCsvCell(costStr),
          escapeCsvCell(plain.currency || 'INR'),
          escapeCsvCell(plain.is_tax_inclusive ? 'TRUE' : 'FALSE'),
          escapeCsvCell(plain.track_inventory ? 'TRUE' : 'FALSE'),
          escapeCsvCell(plain.reorder_level ?? ''),
          escapeCsvCell(plain.status),
          escapeCsvCell(plain.created_at ? new Date(plain.created_at).toISOString() : '')
        ].join(',');
      });

      const csvContent = [headers.join(','), ...rows].join('\r\n');
      return {
        format: 'csv',
        contentType: 'text/csv; charset=utf-8',
        filename: `products-export-${new Date().toISOString().slice(0, 10)}.csv`,
        data: csvContent,
        count: products.length
      };
    }

    return {
      format: 'json',
      contentType: 'application/json',
      filename: `products-export-${new Date().toISOString().slice(0, 10)}.json`,
      data: products.map((p) => serializeProduct(p, { canReadCost })),
      count: products.length
    };
  }

  // ---- Categories ----

  async listCategories(organizationId, query = {}) {
    const categories = await categoryRepository.listByOrg(organizationId, query);
    return categories;
  }

  async createCategory(organizationId, payload, actorId, { correlationId } = {}) {
    return sequelize.transaction(async (transaction) => {
      if (payload.parentId) {
        const parent = await categoryRepository.findByIdAndOrg(payload.parentId, organizationId, {
          transaction
        });
        if (!parent) {
          throw new BadRequestError('Parent category does not exist in this organization');
        }
      }

      const baseSlug = toSlug(payload.name);
      let slug = baseSlug;
      let counter = 1;
      while (await categoryRepository.findBySlug(slug, organizationId, { transaction })) {
        counter += 1;
        slug = `${baseSlug}-${counter}`;
      }

      const category = await categoryRepository.create(
        {
          organization_id: organizationId,
          name: payload.name,
          slug,
          description: payload.description || null,
          parent_id: payload.parentId || null,
          status: 'active',
          created_by: actorId || null,
          updated_by: actorId || null
        },
        { transaction }
      );

      await productPublisher.publish({
        type: PRODUCT_EVENT_TYPES.PRODUCT_CATEGORY_CREATED,
        aggregateType: 'product_category',
        aggregateId: category.id,
        organizationId,
        actorId,
        correlationId,
        transaction,
        data: {
          id: category.id,
          organization_id: organizationId,
          name: category.name,
          slug: category.slug,
          parent_id: category.parent_id
        }
      });

      return category;
    });
  }

  async updateCategory(organizationId, categoryId, payload, actorId, { correlationId } = {}) {
    return sequelize.transaction(async (transaction) => {
      const category = await categoryRepository.findByIdAndOrg(categoryId, organizationId, {
        transaction
      });
      if (!category) {
        throw new NotFoundError('Product category not found');
      }

      if (payload.parentId !== undefined && payload.parentId !== null) {
        if (payload.parentId === category.id) {
          throw new BadRequestError('Category cannot be its own parent');
        }
        let cursor = await categoryRepository.findByIdAndOrg(payload.parentId, organizationId, {
          transaction
        });
        if (!cursor) {
          throw new BadRequestError('Target parent category does not exist in this organization');
        }
        // Prevent ancestor cycles
        const visited = new Set([category.id]);
        while (cursor) {
          if (visited.has(cursor.id)) {
            throw new BadRequestError('Circular category hierarchy detected');
          }
          visited.add(cursor.id);
          cursor = cursor.parent_id
            ? await categoryRepository.findByIdAndOrg(cursor.parent_id, organizationId, { transaction })
            : null;
        }
      }

      const updateFields = { updated_by: actorId || null };
      if (payload.name !== undefined) updateFields.name = payload.name;
      if (payload.description !== undefined) updateFields.description = payload.description;
      if (payload.parentId !== undefined) updateFields.parent_id = payload.parentId;
      if (payload.status !== undefined) updateFields.status = payload.status;

      await categoryRepository.update(category, updateFields, { transaction });

      await productPublisher.publish({
        type: PRODUCT_EVENT_TYPES.PRODUCT_CATEGORY_UPDATED,
        aggregateType: 'product_category',
        aggregateId: category.id,
        organizationId,
        actorId,
        correlationId,
        transaction,
        data: {
          id: category.id,
          organization_id: organizationId,
          name: category.name,
          status: category.status,
          parent_id: category.parent_id
        }
      });

      return category;
    });
  }

  async deleteCategory(organizationId, categoryId, actorId, { correlationId } = {}) {
    return sequelize.transaction(async (transaction) => {
      const category = await categoryRepository.findByIdAndOrg(categoryId, organizationId, {
        transaction
      });
      if (!category) {
        throw new NotFoundError('Product category not found');
      }

      const childCount = await categoryRepository.countChildren(category.id, organizationId, {
        transaction
      });
      if (childCount > 0) {
        throw new ConflictError('Cannot delete category while child subcategories exist');
      }

      const productCount = await categoryRepository.countLinkedProducts(
        category.id,
        organizationId,
        { transaction }
      );
      if (productCount > 0) {
        throw new ConflictError('Cannot delete category while products are assigned to it');
      }

      const snapshot = { id: category.id, name: category.name, organization_id: organizationId };
      await categoryRepository.destroy(category, { transaction });

      await productPublisher.publish({
        type: PRODUCT_EVENT_TYPES.PRODUCT_CATEGORY_DELETED,
        aggregateType: 'product_category',
        aggregateId: snapshot.id,
        organizationId,
        actorId,
        correlationId,
        transaction,
        data: snapshot
      });

      return { deleted: true, id: snapshot.id };
    });
  }

  // ---- Units & Tax Categories ----

  async listUnits(organizationId, query = {}) {
    return unitRepository.listAccessible(organizationId, query);
  }

  async createUnit(organizationId, payload, actorId) {
    const existing = await unitRepository.findByCodeInScope(payload.code, organizationId);
    if (existing) {
      throw new ConflictError(`Unit with code '${payload.code}' already exists`);
    }

    return unitRepository.create({
      organization_id: organizationId,
      code: payload.code,
      name: payload.name,
      description: payload.description || null,
      is_system: false,
      status: 'active',
      created_by: actorId || null
    });
  }

  async listTaxCategories(organizationId, query = {}) {
    return taxCategoryRepository.listAccessible(organizationId, query);
  }

  async createTaxCategory(organizationId, payload, actorId, { correlationId } = {}) {
    const existing = await taxCategoryRepository.findByCodeInScope(payload.code, organizationId);
    if (existing) {
      throw new ConflictError(`Tax category with code '${payload.code}' already exists`);
    }

    return sequelize.transaction(async (transaction) => {
      const created = await taxCategoryRepository.create(
        {
          organization_id: organizationId,
          code: payload.code,
          name: payload.name,
          tax_rate: Number(payload.taxRate).toFixed(2),
          tax_type: payload.taxType || 'custom',
          description: payload.description || null,
          is_system: false,
          status: 'active',
          created_by: actorId || null
        },
        { transaction }
      );

      await productPublisher.publish({
        type: PRODUCT_EVENT_TYPES.PRODUCT_TAX_CATEGORY_UPDATED,
        aggregateType: 'product_tax_category',
        aggregateId: created.id,
        organizationId,
        actorId,
        correlationId,
        transaction,
        data: {
          id: created.id,
          organization_id: organizationId,
          code: created.code,
          tax_rate: created.tax_rate,
          tax_type: created.tax_type
        }
      });

      return created;
    });
  }
}

export const productService = new ProductService();
