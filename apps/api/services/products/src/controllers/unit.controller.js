import { productService } from '../services/product.service.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import { createUnitSchema } from '../validators/unit.validator.js';

export class UnitController {
  async list(req, res, next) {
    try {
      const units = await productService.listUnits(req.organizationId, {
        includeArchived: req.query.includeArchived === 'true'
      });
      return sendSuccess(res, units);
    } catch (err) {
      return next(err);
    }
  }

  async create(req, res, next) {
    try {
      const payload = createUnitSchema.parse(req.body);
      const unit = await productService.createUnit(req.organizationId, payload, req.user.id);
      return sendCreated(res, unit);
    } catch (err) {
      return next(err);
    }
  }
}

export const unitController = new UnitController();
