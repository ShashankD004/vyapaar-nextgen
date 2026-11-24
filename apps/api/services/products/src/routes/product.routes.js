import { Router } from 'express';
import { categoryController } from '../controllers/category.controller.js';
import { productController } from '../controllers/product.controller.js';
import { taxCategoryController } from '../controllers/tax-category.controller.js';
import { unitController } from '../controllers/unit.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { requirePermission, requireAnyPermission } from '../middleware/authorization.js';
import { organizationContext } from '../middleware/organizationContext.js';

export const productRouter = Router();

productRouter.use(authenticate, organizationContext);

// Dashboard stats, duplicate check, bulk import, export & advanced import
productRouter.get('/stats', requirePermission('products.read'), (req, res, next) =>
  productController.stats(req, res, next)
);
productRouter.get('/export', requireAnyPermission(['products.export', 'products.read']), (req, res, next) =>
  productController.exportProducts(req, res, next)
);
productRouter.post('/import/preview', requireAnyPermission(['products.create', 'products.read']), (req, res, next) =>
  productController.importPreview(req, res, next)
);
productRouter.post('/import', requirePermission('products.create'), (req, res, next) =>
  productController.importExecute(req, res, next)
);
productRouter.get(
  '/duplicates',
  requirePermission('products.duplicates.check'),
  (req, res, next) => productController.checkDuplicates(req, res, next)
);
productRouter.post(
  '/duplicates',
  requirePermission('products.duplicates.check'),
  (req, res, next) => productController.checkDuplicates(req, res, next)
);
productRouter.post('/bulk', requirePermission('products.create'), (req, res, next) =>
  productController.bulkCreate(req, res, next)
);

// Categories & subcategories
productRouter.get(
  '/categories',
  requirePermission('products.categories.read'),
  (req, res, next) => categoryController.list(req, res, next)
);
productRouter.post(
  '/categories',
  requirePermission('products.categories.manage'),
  (req, res, next) => categoryController.create(req, res, next)
);
productRouter.patch(
  '/categories/:categoryId',
  requirePermission('products.categories.manage'),
  (req, res, next) => categoryController.update(req, res, next)
);
productRouter.delete(
  '/categories/:categoryId',
  requirePermission('products.categories.manage'),
  (req, res, next) => categoryController.remove(req, res, next)
);

// Units of measurement
productRouter.get('/units', requirePermission('products.units.read'), (req, res, next) =>
  unitController.list(req, res, next)
);
productRouter.post('/units', requirePermission('products.units.manage'), (req, res, next) =>
  unitController.create(req, res, next)
);

// Tax categories
productRouter.get(
  '/tax-categories',
  requirePermission('products.tax.read'),
  (req, res, next) => taxCategoryController.list(req, res, next)
);
productRouter.post(
  '/tax-categories',
  requirePermission('products.tax.manage'),
  (req, res, next) => taxCategoryController.create(req, res, next)
);

// Core Product CRUD, lifecycle & history
productRouter.get('/', requirePermission('products.read'), (req, res, next) =>
  productController.list(req, res, next)
);
productRouter.post('/', requirePermission('products.create'), (req, res, next) =>
  productController.create(req, res, next)
);
productRouter.get('/:id', requirePermission('products.read'), (req, res, next) =>
  productController.getById(req, res, next)
);
productRouter.patch('/:id', requirePermission('products.update'), (req, res, next) =>
  productController.update(req, res, next)
);
productRouter.post('/:id/archive', requirePermission('products.archive'), (req, res, next) =>
  productController.archive(req, res, next)
);
productRouter.post('/:id/restore', requirePermission('products.restore'), (req, res, next) =>
  productController.restore(req, res, next)
);
productRouter.get(
  '/:id/price-history',
  requirePermission('products.price.read'),
  (req, res, next) => productController.priceHistory(req, res, next)
);
productRouter.get(
  '/:id/activity',
  requirePermission('products.activity.read'),
  (req, res, next) => productController.activity(req, res, next)
);
