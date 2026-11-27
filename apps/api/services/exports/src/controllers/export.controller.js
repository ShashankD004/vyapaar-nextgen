import { uuidSchema } from '@vyapaar/shared';
import { exportJobQueue } from '../queues/export.queue.js';
import { exportService } from '../services/export.service.js';
import { sendCreated, sendPaginated, sendSuccess } from '../utils/response.js';
import { createExportSchema, listExportsQuerySchema } from '../validators/export.validator.js';

function assertUuid(id) {
  return uuidSchema.parse(id);
}

export class ExportController {
  async templates(_req, res) {
    return sendSuccess(res, exportService.getTemplates());
  }

  async formats(_req, res) {
    return sendSuccess(res, exportService.getFormats());
  }

  async stats(req, res, next) {
    try {
      const data = await exportService.getStats(req.organizationId);
      return sendSuccess(res, data);
    } catch (err) {
      return next(err);
    }
  }

  async create(req, res, next) {
    try {
      const payload = createExportSchema.parse({
        ...req.body,
        idempotencyKey: req.body?.idempotencyKey || req.headers['idempotency-key'] || null
      });
      const job = await exportService.createExportJob(req.organizationId, payload, req.user, {
        authHeader: req.headers.authorization,
        correlationId: req.correlationId,
        enqueueFn: (jobId) => exportJobQueue.enqueue(jobId)
      });
      return sendCreated(res, job);
    } catch (err) {
      return next(err);
    }
  }

  async list(req, res, next) {
    try {
      const query = listExportsQuerySchema.parse(req.query);
      const result = await exportService.listExports(req.organizationId, query, req.user);
      return sendPaginated(res, result);
    } catch (err) {
      return next(err);
    }
  }

  async getById(req, res, next) {
    try {
      const id = assertUuid(req.params.id);
      const job = await exportService.getExportById(req.organizationId, id, req.user);
      return sendSuccess(res, job);
    } catch (err) {
      return next(err);
    }
  }

  async summary(req, res, next) {
    try {
      const id = assertUuid(req.params.id);
      const job = await exportService.getExportById(req.organizationId, id, req.user);
      return sendSuccess(res, {
        id: job.id,
        exportName: job.export_name,
        exportType: job.export_type,
        format: job.format,
        status: job.status,
        progress: job.progress,
        totalRecords: job.total_records,
        fileSize: job.file_size,
        checksum: job.checksum,
        filters: job.filters,
        selectedColumns: job.selected_columns,
        createdAt: job.created_at,
        completedAt: job.completed_at,
        expiresAt: job.expires_at
      });
    } catch (err) {
      return next(err);
    }
  }

  async cancel(req, res, next) {
    try {
      const id = assertUuid(req.params.id);
      const job = await exportService.cancelExportJob(req.organizationId, id, req.user);
      return sendSuccess(res, job);
    } catch (err) {
      return next(err);
    }
  }

  async download(req, res, next) {
    try {
      const id = assertUuid(req.params.id);
      const { buffer, fileName, contentType } = await exportService.downloadExportFile(
        req.organizationId,
        id,
        req.user,
        {
          authHeader: req.headers.authorization,
          correlationId: req.correlationId
        }
      );
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.status(200).send(buffer);
    } catch (err) {
      return next(err);
    }
  }
}

export const exportController = new ExportController();
