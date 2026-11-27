import { randomUUID } from 'node:crypto';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError
} from '@vyapaar/shared';
import { config } from '../config/env.js';
import {
  EXPORT_FORMATS,
  EXPORT_STATUSES,
  EXPORT_TEMPLATES,
  getExportTemplate
} from '../constants/export-templates.js';
import { EXPORT_EVENT_TYPES } from '../events/export.events.js';
import { exportPublisher } from '../events/export.publisher.js';
import { verifyDirectPermission } from '../middleware/authorization.js';
import { ExportJob } from '../models/index.js';
import { exportRepository } from '../repositories/export.repository.js';
import {
  generateCsvBuffer,
  generateJsonBuffer,
  generatePdfBuffer,
  generateXlsxBuffer
} from '../utils/formatters.js';
import { sourceAdapterService } from './source-adapter.service.js';
import { exportStorageService } from './storage.service.js';

// In-memory runtime auth context for background jobs (never persisted in DB)
const jobAuthContext = new Map();

export function setJobRuntimeAuth(jobId, ctx) {
  jobAuthContext.set(jobId, ctx);
}

export function clearJobRuntimeAuth(jobId) {
  jobAuthContext.delete(jobId);
}

export class ExportService {
  getTemplates() {
    return Object.values(EXPORT_TEMPLATES);
  }

  getFormats() {
    return EXPORT_FORMATS;
  }

  async #resolvePermittedColumns(template, selectedColumns, callerCtx) {
    const allowedSet = new Set(template.allowedColumns);
    const requested =
      Array.isArray(selectedColumns) && selectedColumns.length > 0
        ? selectedColumns.filter((c) => allowedSet.has(c))
        : [...template.allowedColumns];

    if (requested.length === 0) {
      throw new BadRequestError('No valid columns selected for export');
    }

    const finalColumns = [];
    for (const col of requested) {
      const sensitivePerm = template.sensitiveColumns?.[col];
      if (sensitivePerm) {
        const hasSensitive = await verifyDirectPermission({
          ...callerCtx,
          permissionKey: sensitivePerm
        });
        if (!hasSensitive) {
          continue;
        }
      }
      finalColumns.push(col);
    }

    return finalColumns;
  }

  #validateDateRange(filters = {}) {
    if (filters.dateFrom && filters.dateTo) {
      const start = new Date(`${filters.dateFrom}T00:00:00Z`);
      const end = new Date(`${filters.dateTo}T00:00:00Z`);
      if (end < start) {
        throw new BadRequestError('dateTo cannot be earlier than dateFrom');
      }
      const diffDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
      if (diffDays > config.limits.maxDateRangeDays) {
        throw new BadRequestError(
          `Date range (${diffDays} days) exceeds maximum allowed (${config.limits.maxDateRangeDays} days)`
        );
      }
    }
  }

  async createExportJob(organizationId, payload, user, { authHeader, correlationId, enqueueFn } = {}) {
    const template = getExportTemplate(payload.exportType);
    if (!template) {
      throw new BadRequestError(`Unsupported exportType: ${payload.exportType}`);
    }
    if (!template.supportedFormats.includes(payload.format)) {
      throw new BadRequestError(
        `Format '${payload.format}' is not supported for '${payload.exportType}'`
      );
    }

    this.#validateDateRange(payload.filters);

    if (payload.idempotencyKey) {
      const existing = await exportRepository.findByIdempotencyKey(
        payload.idempotencyKey,
        organizationId
      );
      if (existing) {
        return existing;
      }
    }

    const callerCtx = {
      authHeader,
      organizationId,
      permissions: user.permissions,
      correlationId
    };

    const hasPrimary = await verifyDirectPermission({
      ...callerCtx,
      permissionKey: template.requiredPermission
    });
    const hasFallback = hasPrimary
      ? true
      : await verifyDirectPermission({
          ...callerCtx,
          permissionKey: template.fallbackPermission
        });

    if (!hasFallback) {
      await exportPublisher.publish({
        type: EXPORT_EVENT_TYPES.UNAUTHORIZED_ATTEMPT,
        aggregateId: randomUUID(),
        organizationId,
        actorId: user.id,
        correlationId,
        data: {
          organization_id: organizationId,
          requested_by: user.id,
          export_type: payload.exportType,
          reason: `Missing permission '${template.requiredPermission}'`
        }
      });
      throw new ForbiddenError(
        `Forbidden: Missing required permission '${template.requiredPermission}' for export`
      );
    }

    const activeCount = await exportRepository.countActiveByOrg(organizationId);
    if (activeCount >= config.limits.maxConcurrentPerOrg) {
      throw new ConflictError(
        `Maximum concurrent exports (${config.limits.maxConcurrentPerOrg}) reached for organization. Please wait for active exports to finish.`
      );
    }

    const permittedColumns = await this.#resolvePermittedColumns(
      template,
      payload.selectedColumns,
      callerCtx
    );

    const jobId = randomUUID();
    const exportName =
      payload.exportName ||
      `${template.displayName} (${new Date().toISOString().slice(0, 10)})`;

    const job = await ExportJob.create({
      id: jobId,
      organization_id: organizationId,
      requested_by: user.id,
      export_name: exportName,
      export_type: template.exportType,
      source_service: template.sourceService,
      format: payload.format,
      filters: payload.filters || {},
      selected_columns: permittedColumns,
      status: EXPORT_STATUSES.QUEUED,
      progress: 0,
      idempotency_key: payload.idempotencyKey || null,
      correlation_id: correlationId || null
    });

    setJobRuntimeAuth(job.id, {
      authHeader,
      organizationId,
      permissions: user.permissions,
      correlationId
    });

    await exportPublisher.publish({
      type: EXPORT_EVENT_TYPES.REQUESTED,
      aggregateId: job.id,
      organizationId,
      actorId: user.id,
      correlationId,
      data: {
        id: job.id,
        organization_id: organizationId,
        requested_by: user.id,
        export_type: job.export_type,
        format: job.format,
        status: job.status
      }
    });

    if (enqueueFn) {
      await enqueueFn(job.id);
    }

    return job;
  }

  async processExportJob(jobId) {
    const job = await ExportJob.findByPk(jobId);
    if (!job) return null;

    if (job.status === EXPORT_STATUSES.CANCELLED || job.status === EXPORT_STATUSES.COMPLETED) {
      clearJobRuntimeAuth(jobId);
      return job;
    }

    const template = getExportTemplate(job.export_type);
    const runtimeAuth = jobAuthContext.get(jobId) || {
      organizationId: job.organization_id,
      correlationId: job.correlation_id
    };

    try {
      // Revalidate authorization before processing (catches revoked permissions between queue & execution)
      if (runtimeAuth.permissions !== undefined || runtimeAuth.authHeader) {
        const hasPrimary = await verifyDirectPermission({
          ...runtimeAuth,
          permissionKey: template.requiredPermission
        });
        const hasFallback = hasPrimary
          ? true
          : await verifyDirectPermission({
              ...runtimeAuth,
              permissionKey: template.fallbackPermission
            });
        if (!hasFallback) {
          throw new ForbiddenError('Authorization revoked prior to export processing');
        }
      }

      await job.update({
        status: EXPORT_STATUSES.PROCESSING,
        started_at: new Date(),
        progress: 10
      });

      const rows = await sourceAdapterService.fetchChunked({
        exportType: job.export_type,
        organizationId: job.organization_id,
        authHeader: runtimeAuth.authHeader,
        correlationId: job.correlation_id,
        filters: job.filters || {},
        maxRows: config.limits.maxRows,
        onProgress: async (processed, total) => {
          const refreshed = await ExportJob.findByPk(jobId);
          if (refreshed?.status === EXPORT_STATUSES.CANCELLED) {
            throw new ConflictError('Export job was cancelled by operator');
          }
          const pct = total > 0 ? Math.min(80, 10 + Math.floor((processed / total) * 70)) : 50;
          await job.update({ processed_records: processed, total_records: total, progress: pct });
        }
      });

      const refreshedBeforeWrite = await ExportJob.findByPk(jobId);
      if (refreshedBeforeWrite?.status === EXPORT_STATUSES.CANCELLED) {
        clearJobRuntimeAuth(jobId);
        return refreshedBeforeWrite;
      }

      const metadata = {
        exportId: job.id,
        exportType: job.export_type,
        organizationId: job.organization_id,
        generatedAt: new Date().toISOString(),
        filters: job.filters || {},
        snapshotNote: 'Authoritative source-service snapshot at generation timestamp'
      };

      let buffer;
      if (job.format === 'csv') {
        buffer = generateCsvBuffer({ columns: job.selected_columns, rows });
      } else if (job.format === 'xlsx') {
        buffer = generateXlsxBuffer({ columns: job.selected_columns, rows, metadata });
      } else if (job.format === 'pdf') {
        buffer = generatePdfBuffer({ columns: job.selected_columns, rows, metadata });
      } else {
        buffer = generateJsonBuffer({ columns: job.selected_columns, rows, metadata });
      }

      if (buffer.length > config.limits.maxFileSizeBytes) {
        throw new BadRequestError(
          `Generated file (${buffer.length} bytes) exceeds maximum allowed size (${config.limits.maxFileSizeBytes} bytes)`
        );
      }

      const { storageKey, fileSize, checksum } = await exportStorageService.saveFile(
        job.organization_id,
        job.id,
        job.format,
        buffer
      );

      const expiresAt = new Date(Date.now() + config.limits.defaultTtlHours * 3600 * 1000);
      const fileName = `${job.export_type}-export-${job.id.slice(0, 8)}.${job.format}`;

      await job.update({
        status: EXPORT_STATUSES.COMPLETED,
        progress: 100,
        total_records: rows.length,
        processed_records: rows.length,
        file_storage_key: storageKey,
        file_name: fileName,
        file_size: fileSize,
        checksum,
        completed_at: new Date(),
        expires_at: expiresAt
      });

      await exportPublisher.publish({
        type: EXPORT_EVENT_TYPES.COMPLETED,
        aggregateId: job.id,
        organizationId: job.organization_id,
        actorId: job.requested_by,
        correlationId: job.correlation_id,
        data: {
          id: job.id,
          organization_id: job.organization_id,
          requested_by: job.requested_by,
          export_name: job.export_name,
          export_type: job.export_type,
          format: job.format,
          record_count: rows.length,
          file_size: fileSize,
          checksum
        }
      });

      return job;
    } catch (err) {
      const current = await ExportJob.findByPk(jobId);
      if (current && current.status !== EXPORT_STATUSES.CANCELLED) {
        await current.update({
          status: EXPORT_STATUSES.FAILED,
          failure_code: err.code || 'EXPORT_FAILED',
          failure_message: String(err.message || 'Export processing failed').slice(0, 500)
        });

        await exportPublisher.publish({
          type: EXPORT_EVENT_TYPES.FAILED,
          aggregateId: job.id,
          organizationId: job.organization_id,
          actorId: job.requested_by,
          correlationId: job.correlation_id,
          data: {
            id: job.id,
            organization_id: job.organization_id,
            requested_by: job.requested_by,
            export_type: job.export_type,
            failure_code: err.code || 'EXPORT_FAILED'
          }
        });
      }
      return current;
    } finally {
      clearJobRuntimeAuth(jobId);
    }
  }

  async listExports(organizationId, query, caller) {
    const canViewAll = await verifyDirectPermission({
      organizationId,
      permissions: caller.permissions,
      permissionKey: 'roles.read'
    });
    return exportRepository.list(organizationId, {
      ...query,
      ...(canViewAll ? {} : { requestedBy: caller.id })
    });
  }

  async getExportById(organizationId, id, caller) {
    const job = await exportRepository.findByIdAndOrg(id, organizationId);
    if (!job) throw new NotFoundError('Export job not found');

    if (job.requested_by !== caller.id) {
      const isAdmin = await verifyDirectPermission({
        organizationId,
        permissions: caller.permissions,
        permissionKey: 'roles.read'
      });
      if (!isAdmin) {
        throw new ForbiddenError('Access denied: only the requester or an administrator may access this export');
      }
    }

    // Check expiration dynamically
    if (
      job.status === EXPORT_STATUSES.COMPLETED &&
      job.expires_at &&
      new Date(job.expires_at).getTime() <= Date.now()
    ) {
      await job.update({ status: EXPORT_STATUSES.EXPIRED });
      await exportStorageService.deleteFile(job.file_storage_key);
    }

    return job;
  }

  async cancelExportJob(organizationId, id, caller) {
    const job = await this.getExportById(organizationId, id, caller);
    if (![EXPORT_STATUSES.QUEUED, EXPORT_STATUSES.PROCESSING].includes(job.status)) {
      throw new ConflictError(`Cannot cancel export job in '${job.status}' status`);
    }

    await job.update({ status: EXPORT_STATUSES.CANCELLED });
    clearJobRuntimeAuth(job.id);

    await exportPublisher.publish({
      type: EXPORT_EVENT_TYPES.CANCELLED,
      aggregateId: job.id,
      organizationId,
      actorId: caller.id,
      correlationId: job.correlation_id,
      data: {
        id: job.id,
        organization_id: organizationId,
        requested_by: job.requested_by,
        export_type: job.export_type
      }
    });

    return job;
  }

  async downloadExportFile(organizationId, id, caller, { authHeader, correlationId } = {}) {
    const job = await this.getExportById(organizationId, id, caller);

    // Revalidate source permission before download
    const template = getExportTemplate(job.export_type);
    const hasPrimary = await verifyDirectPermission({
      authHeader,
      organizationId,
      permissions: caller.permissions,
      permissionKey: template.requiredPermission,
      correlationId
    });
    const hasFallback = hasPrimary
      ? true
      : await verifyDirectPermission({
          authHeader,
          organizationId,
          permissions: caller.permissions,
          permissionKey: template.fallbackPermission,
          correlationId
        });

    if (!hasFallback) {
      throw new ForbiddenError('Access denied: export permission revoked');
    }

    if (job.status === EXPORT_STATUSES.EXPIRED) {
      throw new ConflictError('Export file has expired and is no longer available for download');
    }
    if (job.status !== EXPORT_STATUSES.COMPLETED) {
      throw new ConflictError(`Export job is in '${job.status}' status and is not ready for download`);
    }

    const buffer = await exportStorageService.readFile(
      organizationId,
      job.file_storage_key,
      job.checksum
    );

    await exportPublisher.publish({
      type: EXPORT_EVENT_TYPES.DOWNLOADED,
      aggregateId: job.id,
      organizationId,
      actorId: caller.id,
      correlationId,
      data: {
        id: job.id,
        organization_id: organizationId,
        downloaded_by: caller.id,
        file_name: job.file_name,
        checksum: job.checksum
      }
    });

    const contentTypes = {
      csv: 'text/csv; charset=utf-8',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      pdf: 'application/pdf',
      json: 'application/json; charset=utf-8'
    };

    return {
      buffer,
      fileName: job.file_name,
      contentType: contentTypes[job.format] || 'application/octet-stream'
    };
  }

  async getStats(organizationId) {
    const all = await ExportJob.findAll({ where: { organization_id: organizationId } });
    const stats = {
      totalExports: all.length,
      queuedCount: 0,
      processingCount: 0,
      completedCount: 0,
      failedCount: 0,
      cancelledCount: 0,
      expiredCount: 0,
      totalStorageBytes: 0
    };

    for (const job of all) {
      if (job.status === 'QUEUED') stats.queuedCount += 1;
      if (job.status === 'PROCESSING') stats.processingCount += 1;
      if (job.status === 'COMPLETED') {
        stats.completedCount += 1;
        stats.totalStorageBytes += Number(job.file_size || 0);
      }
      if (job.status === 'FAILED') stats.failedCount += 1;
      if (job.status === 'CANCELLED') stats.cancelledCount += 1;
      if (job.status === 'EXPIRED') stats.expiredCount += 1;
    }

    return stats;
  }
}

export const exportService = new ExportService();
