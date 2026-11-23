import { TemplateService } from '../services/template.service.js';
import { CREATE_TEMPLATE_SCHEMA, UPDATE_TEMPLATE_SCHEMA } from '../validators/communications.validator.js';

export class TemplateController {
  static async createTemplate(req, res, next) {
    try {
      const parsed = CREATE_TEMPLATE_SCHEMA.parse(req.body);
      const template = await TemplateService.createTemplate(req.organizationId, parsed, req.user?.id);

      return res.status(201).json({
        success: true,
        data: template
      });
    } catch (err) {
      next(err);
    }
  }

  static async listTemplates(req, res, next) {
    try {
      const { channel, purpose, language, status, search, page, limit, sortBy, sortOrder } = req.query;

      const result = await TemplateService.listTemplates(
        req.organizationId,
        { channel, purpose, language, status, search },
        { page: Number(page) || 1, limit: Number(limit) || 20, sortBy, sortOrder }
      );

      return res.status(200).json({
        success: true,
        data: result.rows,
        pagination: {
          total: result.count,
          page: Number(page) || 1,
          limit: Number(limit) || 20,
          totalPages: Math.ceil(result.count / (Number(limit) || 20))
        }
      });
    } catch (err) {
      next(err);
    }
  }

  static async getTemplate(req, res, next) {
    try {
      const template = await TemplateService.getTemplate(req.params.id, req.organizationId);
      return res.status(200).json({
        success: true,
        data: template
      });
    } catch (err) {
      next(err);
    }
  }

  static async updateTemplate(req, res, next) {
    try {
      const parsed = UPDATE_TEMPLATE_SCHEMA.parse(req.body);
      const updated = await TemplateService.updateTemplate(req.params.id, req.organizationId, parsed);

      return res.status(200).json({
        success: true,
        data: updated
      });
    } catch (err) {
      next(err);
    }
  }

  static async previewTemplate(req, res, next) {
    try {
      const preview = await TemplateService.renderPreview(req.params.id, req.organizationId, req.body.variables || {});
      return res.status(200).json({
        success: true,
        data: preview
      });
    } catch (err) {
      next(err);
    }
  }

  static async activateTemplate(req, res, next) {
    try {
      const updated = await TemplateService.updateTemplate(req.params.id, req.organizationId, { template_status: 'active' });
      return res.status(200).json({
        success: true,
        data: updated
      });
    } catch (err) {
      next(err);
    }
  }

  static async archiveTemplate(req, res, next) {
    try {
      const updated = await TemplateService.updateTemplate(req.params.id, req.organizationId, { template_status: 'archived' });
      return res.status(200).json({
        success: true,
        data: updated
      });
    } catch (err) {
      next(err);
    }
  }
}
