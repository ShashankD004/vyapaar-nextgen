import { IntegrityService } from '../services/integrity.service.js';
import { verifyIntegritySchema } from '../validators/audit.validator.js';

export class IntegrityController {
  static async verify(req, res, next) {
    try {
      const validated = verifyIntegritySchema.parse(req.body || {});
      const result = await IntegrityService.verifyTenantStream(req.organizationId, validated);
      res.json({
        success: true,
        data: result
      });
    } catch (err) {
      next(err);
    }
  }

  static async listCheckpoints(req, res, next) {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit, 10) : 20;
      const checkpoints = await IntegrityService.listCheckpoints(req.organizationId, limit);
      res.json({
        success: true,
        data: checkpoints
      });
    } catch (err) {
      next(err);
    }
  }
}
