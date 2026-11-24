import { uuidSchema } from '@vyapaar/shared';
import { checkCallerPermission } from '../middleware/authorization.js';
import { productService } from '../services/product.service.js';
import { sendCreated, sendPaginated, sendSuccess } from '../utils/response.js';
import {
  bulkCreateProductsSchema,
  createProductSchema,
  duplicateCheckSchema,
  exportProductsQuerySchema,
  importExecuteSchema,
  importPreviewSchema,
  listProductsQuerySchema,
  updateProductSchema
} from '../validators/product.validator.js';

function assertUuid(id) {
  return uuidSchema.parse(id);
}

export class ProductController {
  async list(req, res, next) {
    try {
      const query = listProductsQuerySchema.parse(req.query);
      const canReadCost = await checkCallerPermission(req, 'products.cost.read');
      const result = await productService.listProducts(req.organizationId, query, { canReadCost });
      return sendPaginated(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async stats(req, res, next) {
    try {
      const stats = await productService.getDashboardStats(req.organizationId);
      return sendSuccess(res, stats);
    } catch (err) {
      return next(err);
    }
  }

  async checkDuplicates(req, res, next) {
    try {
      const params = duplicateCheckSchema.parse({ ...req.query, ...req.body });
      const result = await productService.checkDuplicates(req.organizationId, params);
      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async create(req, res, next) {
    try {
      const payload = createProductSchema.parse(req.body);
      const [canUpdateCost, canReadCost] = await Promise.all([
        checkCallerPermission(req, 'products.cost.update'),
        checkCallerPermission(req, 'products.cost.read')
      ]);
      const product = await productService.createProduct(
        req.organizationId,
        payload,
        req.user.id,
        {
          correlationId: req.correlationId,
          canUpdateCost,
          canReadCost
        }
      );
      return sendCreated(res, product);
    } catch (err) {
      return next(err);
    }
  }

  async bulkCreate(req, res, next) {
    try {
      const { items } = bulkCreateProductsSchema.parse(req.body);
      const [canUpdateCost, canReadCost] = await Promise.all([
        checkCallerPermission(req, 'products.cost.update'),
        checkCallerPermission(req, 'products.cost.read')
      ]);
      const result = await productService.bulkCreateProducts(
        req.organizationId,
        items,
        req.user.id,
        {
          correlationId: req.correlationId,
          canUpdateCost,
          canReadCost
        }
      );
      return sendCreated(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async importPreview(req, res, next) {
    try {
      const { items } = importPreviewSchema.parse(req.body);
      const result = await productService.importPreview(req.organizationId, items);
      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async importExecute(req, res, next) {
    try {
      const { items, duplicateStrategy } = importExecuteSchema.parse(req.body);
      const [canUpdateCost, canReadCost] = await Promise.all([
        checkCallerPermission(req, 'products.cost.update'),
        checkCallerPermission(req, 'products.cost.read')
      ]);
      const result = await productService.importExecute(
        req.organizationId,
        items,
        duplicateStrategy,
        req.user.id,
        {
          correlationId: req.correlationId,
          canUpdateCost,
          canReadCost
        }
      );
      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async exportProducts(req, res, next) {
    try {
      const query = exportProductsQuerySchema.parse(req.query);
      const canReadCost = await checkCallerPermission(req, 'products.cost.read');
      const result = await productService.exportProducts(
        req.organizationId,
        query,
        query.format,
        req.user.id,
        {
          correlationId: req.correlationId,
          canReadCost
        }
      );

      if (query.format === 'csv' && (req.headers.accept?.includes('text/csv') || req.query.download === 'true')) {
        res.setHeader('Content-Type', result.contentType);
        res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
        return res.status(200).send(result.data);
      }

      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async getById(req, res, next) {
    try {
      const id = assertUuid(req.params.id);
      const canReadCost = await checkCallerPermission(req, 'products.cost.read');
      const product = await productService.getProductById(req.organizationId, id, { canReadCost });
      return sendSuccess(res, product);
    } catch (err) {
      return next(err);
    }
  }

  async update(req, res, next) {
    try {
      const id = assertUuid(req.params.id);
      const payload = updateProductSchema.parse(req.body);
      const [canUpdatePrice, canUpdateCost, canReadCost] = await Promise.all([
        checkCallerPermission(req, 'products.price.update'),
        checkCallerPermission(req, 'products.cost.update'),
        checkCallerPermission(req, 'products.cost.read')
      ]);
      const product = await productService.updateProduct(
        req.organizationId,
        id,
        payload,
        req.user.id,
        {
          correlationId: req.correlationId,
          canUpdatePrice,
          canUpdateCost,
          canReadCost
        }
      );
      return sendSuccess(res, product);
    } catch (err) {
      return next(err);
    }
  }

  async archive(req, res, next) {
    try {
      const id = assertUuid(req.params.id);
      const canReadCost = await checkCallerPermission(req, 'products.cost.read');
      const product = await productService.archiveProduct(req.organizationId, id, req.user.id, {
        correlationId: req.correlationId,
        canReadCost
      });
      return sendSuccess(res, product);
    } catch (err) {
      return next(err);
    }
  }

  async restore(req, res, next) {
    try {
      const id = assertUuid(req.params.id);
      const canReadCost = await checkCallerPermission(req, 'products.cost.read');
      const product = await productService.restoreProduct(req.organizationId, id, req.user.id, {
        correlationId: req.correlationId,
        canReadCost
      });
      return sendSuccess(res, product);
    } catch (err) {
      return next(err);
    }
  }

  async priceHistory(req, res, next) {
    try {
      const id = assertUuid(req.params.id);
      const canReadCost = await checkCallerPermission(req, 'products.cost.read');
      const result = await productService.getPriceHistory(req.organizationId, id, req.query, {
        canReadCost
      });
      return sendPaginated(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async activity(req, res, next) {
    try {
      const id = assertUuid(req.params.id);
      const result = await productService.getActivityTimeline(req.organizationId, id, req.query);
      return sendPaginated(res, result);
    } catch (err) {
      return next(err);
    }
  }
}

export const productController = new ProductController();
