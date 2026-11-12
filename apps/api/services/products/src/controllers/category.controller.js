import { uuidSchema } from '@vyapaar/shared';
import { productService } from '../services/product.service.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import { createCategorySchema, updateCategorySchema } from '../validators/category.validator.js';

export class CategoryController {
  async list(req, res, next) {
    try {
      const includeArchived = req.query.includeArchived === 'true';
      const categories = await productService.listCategories(req.organizationId, {
        includeArchived,
        parentId: req.query.parentId
      });
      return sendSuccess(res, categories);
    } catch (err) {
      return next(err);
    }
  }

  async create(req, res, next) {
    try {
      const payload = createCategorySchema.parse(req.body);
      const category = await productService.createCategory(
        req.organizationId,
        payload,
        req.user.id,
        { correlationId: req.correlationId }
      );
      return sendCreated(res, category);
    } catch (err) {
      return next(err);
    }
  }

  async update(req, res, next) {
    try {
      const categoryId = uuidSchema.parse(req.params.categoryId);
      const payload = updateCategorySchema.parse(req.body);
      const category = await productService.updateCategory(
        req.organizationId,
        categoryId,
        payload,
        req.user.id,
        { correlationId: req.correlationId }
      );
      return sendSuccess(res, category);
    } catch (err) {
      return next(err);
    }
  }

  async remove(req, res, next) {
    try {
      const categoryId = uuidSchema.parse(req.params.categoryId);
      const result = await productService.deleteCategory(
        req.organizationId,
        categoryId,
        req.user.id,
        { correlationId: req.correlationId }
      );
      return sendSuccess(res, result);
    } catch (err) {
      return next(err);
    }
  }
}

export const categoryController = new CategoryController();
