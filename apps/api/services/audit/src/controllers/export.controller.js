import { ExportService } from '../services/export.service.js';
import { exportAuditSchema } from '../validators/audit.validator.js';

export class ExportController {
  static async export(req, res, next) {
    try {
      const validated = exportAuditSchema.parse(req.body || {});
      const actorContext = {
        id: req.user?.id,
        name: req.user?.name,
        actorType: 'user'
      };

      const result = await ExportService.exportAuditEvents(req.organizationId, validated, actorContext);

      res.setHeader('Content-Type', result.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
      res.send(result.data);
    } catch (err) {
      next(err);
    }
  }
}
