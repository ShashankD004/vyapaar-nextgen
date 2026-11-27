import { uuidSchema } from '@vyapaar/shared';
import { reportService } from '../services/report.service.js';
import { sendCreated, sendPaginated, sendSuccess } from '../utils/response.js';
import {
  createCustomReportSchema,
  createScheduleSchema,
  runReportSchema,
  updateScheduleSchema
} from '../validators/report.validator.js';

export class ReportController {
  async catalogue(req, res, next) {
    try {
      const items = await reportService.listCatalogue(req.organizationId, req.query);
      return sendSuccess(res, items);
    } catch (err) {
      return next(err);
    }
  }

  async categories(_req, res) {
    return sendSuccess(res, reportService.getCategories());
  }

  async getDefinition(req, res, next) {
    try {
      const def = await reportService.getDefinitionByCode(req.organizationId, req.params.reportCode);
      return sendSuccess(res, def);
    } catch (err) {
      return next(err);
    }
  }

  async createDefinition(req, res, next) {
    try {
      const payload = createCustomReportSchema.parse(req.body);
      const created = await reportService.createCustomDefinition(req.organizationId, payload, req.user.id, {
        correlationId: req.correlationId
      });
      return sendCreated(res, created);
    } catch (err) {
      return next(err);
    }
  }

  async run(req, res, next) {
    try {
      const payload = runReportSchema.parse(req.body || {});
      const execution = await reportService.runReport(
        req.organizationId,
        req.params.reportCode,
        payload,
        req.user,
        {
          authHeader: req.headers.authorization,
          correlationId: req.correlationId
        }
      );
      return sendCreated(res, execution);
    } catch (err) {
      return next(err);
    }
  }

  async listExecutions(req, res, next) {
    try {
      const resData = await reportService.listExecutions(req.organizationId, req.query);
      return sendPaginated(res, resData);
    } catch (err) {
      return next(err);
    }
  }

  async getExecution(req, res, next) {
    try {
      const id = uuidSchema.parse(req.params.id);
      const exec = await reportService.getExecutionById(req.organizationId, id);
      return sendSuccess(res, exec);
    } catch (err) {
      return next(err);
    }
  }

  async cancelExecution(req, res, next) {
    try {
      const id = uuidSchema.parse(req.params.id);
      const exec = await reportService.cancelExecution(req.organizationId, id);
      return sendSuccess(res, exec);
    } catch (err) {
      return next(err);
    }
  }

  async downloadExecution(req, res, next) {
    try {
      const id = uuidSchema.parse(req.params.id);
      const { buffer, contentType, fileName } = await reportService.downloadExecution(
        req.organizationId,
        id,
        req.user,
        { authHeader: req.headers.authorization, correlationId: req.correlationId }
      );
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      return res.status(200).send(buffer);
    } catch (err) {
      return next(err);
    }
  }

  async listSchedules(req, res, next) {
    try {
      const items = await reportService.listSchedules(req.organizationId);
      return sendSuccess(res, items);
    } catch (err) {
      return next(err);
    }
  }

  async createSchedule(req, res, next) {
    try {
      const payload = createScheduleSchema.parse(req.body);
      const sched = await reportService.createSchedule(req.organizationId, payload, req.user.id, {
        correlationId: req.correlationId
      });
      return sendCreated(res, sched);
    } catch (err) {
      return next(err);
    }
  }

  async updateSchedule(req, res, next) {
    try {
      const id = uuidSchema.parse(req.params.id);
      const payload = updateScheduleSchema.parse(req.body);
      const sched = await reportService.updateSchedule(req.organizationId, id, payload, req.user.id, {
        correlationId: req.correlationId
      });
      return sendSuccess(res, sched);
    } catch (err) {
      return next(err);
    }
  }

  async deleteSchedule(req, res, next) {
    try {
      const id = uuidSchema.parse(req.params.id);
      const out = await reportService.deleteSchedule(req.organizationId, id);
      return sendSuccess(res, out);
    } catch (err) {
      return next(err);
    }
  }
}

export const reportController = new ReportController();
