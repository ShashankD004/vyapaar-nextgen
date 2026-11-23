import { AuditService } from '../services/audit.service.js';
import { queryAuditSchema, createAuditEventSchema } from '../validators/audit.validator.js';

export class AuditController {
  static async queryEvents(req, res, next) {
    try {
      const validated = queryAuditSchema.parse(req.query);
      const result = await AuditService.queryEvents(req.organizationId, validated);
      res.json({
        success: true,
        data: result.events,
        pagination: result.pagination
      });
    } catch (err) {
      next(err);
    }
  }

  static async getEventById(req, res, next) {
    try {
      const result = await AuditService.getEventById(req.organizationId, req.params.id);
      res.json({
        success: true,
        data: result.event,
        integrity: result.integrity
      });
    } catch (err) {
      next(err);
    }
  }

  static async recordEvent(req, res, next) {
    try {
      const validated = createAuditEventSchema.parse(req.body);
      const eventData = {
        ...validated,
        organization_id: req.organizationId,
        actor_id: validated.actor_id || req.user?.id || 'system',
        actor_type: validated.actor_type || (req.user ? 'user' : 'system'),
        actor_display_name: validated.actor_display_name || req.user?.name || null
      };

      const event = await AuditService.recordEvent(eventData);
      res.status(201).json({
        success: true,
        data: event
      });
    } catch (err) {
      next(err);
    }
  }
}
