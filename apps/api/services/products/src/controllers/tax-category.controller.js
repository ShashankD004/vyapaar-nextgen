import { productService } from '../services/product.service.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import { createTaxCategorySchema } from '../validators/tax-category.validator.js';

export class TaxCategoryController {
  async list(req, res, next) {
    try {
      const categories = await productService.listTaxCategories(req.organizationId, {
        includeArchived: req.query.includeArchived === 'true'
      });
      return sendSuccess(res, categories);
    } catch (err) {
      return next(err);
    }
  }

  async create(req, res, next) {
    try {
      const payload = createTaxCategorySchema.parse(req.body);
      const created = await productService.createTaxCategory(
        req.organizationId,
        payload,
        req.user.id,
        { correlationId: req.correlationId }
      );
      return sendCreated(res, created);
    } catch (err) {
      return next(err);
    }
  }
}

export const taxCategoryController = new TaxCategoryController();
