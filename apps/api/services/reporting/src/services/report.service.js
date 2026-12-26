import fs from 'node:fs/promises';
import path from 'node:path';
import { Op } from 'sequelize';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '@vyapaar/shared';
import { config } from '../config/env.js';
import { REPORT_CATEGORIES, REPORT_STATUSES, SYSTEM_REPORT_DEFINITIONS } from '../constants/report-catalogue.js';
import { REPORT_EVENT_TYPES } from '../events/report.events.js';
import { reportPublisher } from '../events/report.publisher.js';
import { verifyDirectPermission } from '../middleware/authorization.js';
import { ReportDefinition, ReportExecution, ReportSchedule } from '../models/index.js';
import { formatReportBuffer } from '../formatters/report-formatter.js';
import { reportGenerator } from '../report-generators/report-generator.service.js';

export function computeNextRunAt(frequency, runTime = '09:00', fromDate = new Date()) {
  const [hh, mm] = runTime.split(':').map((n) => Number(n) || 0);
  const next = new Date(fromDate.getTime());
  if (frequency === 'daily') next.setUTCDate(next.getUTCDate() + 1);
  else if (frequency === 'weekly') next.setUTCDate(next.getUTCDate() + 7);
  else if (frequency === 'monthly') next.setUTCMonth(next.getUTCMonth() + 1);
  // Adjust approximate UTC equivalent for Asia/Kolkata (+05:30) or general scheduling
  next.setUTCHours(hh, mm, 0, 0);
  return next;
}

export class ReportService {
  async ensureSystemDefinitionsSeeded() {
    for (const def of SYSTEM_REPORT_DEFINITIONS) {
      const existing = await ReportDefinition.findOne({
        where: { report_code: def.reportCode, is_system_report: true }
      });
      if (!existing) {
        await ReportDefinition.create({
          organization_id: null,
          report_code: def.reportCode,
          name: def.name,
          description: def.description,
          category: def.category,
          source_services: def.sourceServices,
          supported_formats: def.supportedFormats,
          supported_filters: def.supportedFilters,
          allowed_columns: def.allowedColumns,
          required_permissions: def.requiredPermissions,
          default_sort: def.defaultSort,
          is_system_report: true,
          is_active: true,
          schema_version: def.schemaVersion
        });
      }
    }
  }

  getCategories() {
    return REPORT_CATEGORIES;
  }

  async listCatalogue(organizationId, { category, q } = {}) {
    await this.ensureSystemDefinitionsSeeded();
    const defs = await ReportDefinition.findAll({
      where: {
        is_active: true,
        [Op.or]: [{ organization_id: null, is_system_report: true }, { organization_id: organizationId }]
      },
      order: [['category', 'ASC'], ['name', 'ASC']]
    });
    return defs.filter((d) => {
      if (category && d.category !== category) return false;
      if (q && !d.name.toLowerCase().includes(q.toLowerCase()) && !d.report_code.includes(q.toLowerCase())) {
        return false;
      }
      return true;
    });
  }

  async getDefinitionByCode(organizationId, reportCode) {
    await this.ensureSystemDefinitionsSeeded();
    const def = await ReportDefinition.findOne({
      where: {
        report_code: reportCode,
        is_active: true,
        [Op.or]: [{ organization_id: organizationId }, { organization_id: null, is_system_report: true }]
      }
    });
    if (!def) throw new NotFoundError(`Report definition '${reportCode}' not found`);
    return def;
  }

  async createCustomDefinition(organizationId, payload, actorId, { correlationId } = {}) {
    const base = await this.getDefinitionByCode(organizationId, payload.baseReportCode);
    const existing = await ReportDefinition.findOne({
      where: { organization_id: organizationId, report_code: payload.reportCode }
    });
    if (existing) throw new ConflictError(`Report code '${payload.reportCode}' already exists`);

    const baseAllowed = new Set(base.allowed_columns || []);
    const safeColumns = payload.allowedColumns.filter((c) => baseAllowed.has(c));
    if (safeColumns.length === 0) {
      throw new BadRequestError('Custom report columns must be a subset of the base report allowedColumns');
    }

    const created = await ReportDefinition.create({
      organization_id: organizationId,
      report_code: payload.reportCode,
      name: payload.name,
      description: payload.description || base.description,
      category: payload.category,
      source_services: base.source_services,
      supported_formats: base.supported_formats,
      supported_filters: base.supported_filters,
      allowed_columns: safeColumns,
      required_permissions: base.required_permissions,
      default_sort: base.default_sort,
      is_system_report: false,
      is_active: true,
      schema_version: '1.0.0'
    });

    await reportPublisher.publish({
      type: REPORT_EVENT_TYPES.DEFINITION_CREATED,
      aggregateType: 'report_definition',
      aggregateId: created.id,
      organizationId,
      actorId,
      correlationId,
      data: { id: created.id, report_code: created.report_code, organization_id: organizationId }
    });

    return created;
  }

  async runReport(organizationId, reportCode, payload, user, { authHeader, correlationId, scheduleId = null } = {}) {
    const def = await this.getDefinitionByCode(organizationId, reportCode);
    if (!def.supported_formats.includes(payload.format)) {
      throw new BadRequestError(`Format '${payload.format}' is not supported for '${reportCode}'`);
    }

    for (const perm of def.required_permissions || []) {
      const ok = await verifyDirectPermission({
        authHeader,
        organizationId,
        permissions: user.permissions,
        permissionKey: perm,
        correlationId
      });
      if (!ok) {
        throw new ForbiddenError(`Forbidden: Missing required permission '${perm}' to run '${reportCode}'`);
      }
    }

    const allowedCols = new Set(def.allowed_columns || []);
    const selectedColumns =
      payload.selectedColumns && payload.selectedColumns.length > 0
        ? payload.selectedColumns.filter((c) => allowedCols.has(c))
        : [...def.allowed_columns];

    if (selectedColumns.length === 0) {
      throw new BadRequestError('No valid permitted columns selected');
    }

    const execution = await ReportExecution.create({
      organization_id: organizationId,
      report_definition_id: def.id,
      report_code: def.report_code,
      requested_by: user.id,
      schedule_id: scheduleId,
      filters: payload.filters || {},
      selected_columns: selectedColumns,
      format: payload.format,
      execution_mode: scheduleId ? 'scheduled' : payload.executionMode || 'live',
      timezone: payload.timezone || config.defaultTimezone,
      status: REPORT_STATUSES.RUNNING,
      started_at: new Date(),
      correlation_id: correlationId || null
    });

    try {
      const generated = await reportGenerator.generate(def.report_code, organizationId, {
        filters: payload.filters || {},
        timezone: execution.timezone,
        authHeader,
        correlationId
      });

      const projectedRows = generated.rows.map((row) => {
        const out = {};
        for (const col of selectedColumns) {
          out[col] = row[col] !== undefined ? row[col] : null;
        }
        return out;
      });

      let fileReference = null;
      if (payload.format !== 'json') {
        const formatted = formatReportBuffer({
          format: payload.format,
          reportName: def.name,
          columns: selectedColumns,
          rows: projectedRows,
          metadata: {
            executionId: execution.id,
            executionMode: execution.execution_mode,
            timezone: execution.timezone,
            sourceDataAsOf: generated.sourceDataAsOf
          }
        });
        const orgDir = path.resolve(config.storage.dir, organizationId);
        await fs.mkdir(orgDir, { recursive: true });
        fileReference = `${organizationId}/${execution.id}.${formatted.ext}`;
        await fs.writeFile(path.resolve(config.storage.dir, fileReference), formatted.buffer);
      }

      await execution.update({
        status: REPORT_STATUSES.COMPLETED,
        completed_at: new Date(),
        record_count: projectedRows.length,
        summary_metrics: generated.summaryMetrics,
        result_rows: projectedRows,
        source_data_as_of: new Date(generated.sourceDataAsOf),
        file_reference: fileReference
      });

      await reportPublisher.publish({
        type: REPORT_EVENT_TYPES.EXECUTED,
        aggregateId: execution.id,
        organizationId,
        actorId: user.id,
        correlationId,
        data: {
          id: execution.id,
          organization_id: organizationId,
          report_code: execution.report_code,
          format: execution.format,
          record_count: projectedRows.length,
          requested_by: user.id
        }
      });

      return execution;
    } catch (err) {
      await execution.update({
        status: REPORT_STATUSES.FAILED,
        failure_code: err.code || 'REPORT_FAILED',
        failure_message: String(err.message || 'Report generation failed').slice(0, 500)
      });
      await reportPublisher.publish({
        type: REPORT_EVENT_TYPES.EXECUTION_FAILED,
        aggregateId: execution.id,
        organizationId,
        actorId: user.id,
        correlationId,
        data: { id: execution.id, organization_id: organizationId, report_code: execution.report_code }
      });
      throw err;
    }
  }

  async listExecutions(organizationId, { page = 1, limit = 20, status, reportCode } = {}) {
    const where = { organization_id: organizationId };
    if (status) where.status = status;
    if (reportCode) where.report_code = reportCode;
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
    const { count, rows } = await ReportExecution.findAndCountAll({
      where,
      limit: safeLimit,
      offset: (safePage - 1) * safeLimit,
      order: [['created_at', 'DESC']]
    });
    return {
      items: rows,
      pagination: { page: safePage, limit: safeLimit, total: count, totalPages: Math.max(1, Math.ceil(count / safeLimit)) }
    };
  }

  async getExecutionById(organizationId, id) {
    const exec = await ReportExecution.findOne({ where: { id, organization_id: organizationId } });
    if (!exec) throw new NotFoundError('Report execution not found');
    return exec;
  }

  async cancelExecution(organizationId, id) {
    const exec = await this.getExecutionById(organizationId, id);
    if (![REPORT_STATUSES.QUEUED, REPORT_STATUSES.RUNNING].includes(exec.status)) {
      throw new ConflictError(`Cannot cancel execution in '${exec.status}' status`);
    }
    await exec.update({ status: REPORT_STATUSES.CANCELLED });
    return exec;
  }

  async downloadExecution(organizationId, id, user, { authHeader, correlationId } = {}) {
    const exec = await this.getExecutionById(organizationId, id);
    if (exec.status !== REPORT_STATUSES.COMPLETED) {
      throw new ConflictError(`Execution is in '${exec.status}' status and cannot be downloaded`);
    }

    const def = await this.getDefinitionByCode(organizationId, exec.report_code);
    for (const perm of def.required_permissions || []) {
      const ok = await verifyDirectPermission({
        authHeader,
        organizationId,
        permissions: user.permissions,
        permissionKey: perm,
        correlationId
      });
      if (!ok) throw new ForbiddenError(`Forbidden: Missing permission '${perm}' to download report`);
    }

    const formatted = formatReportBuffer({
      format: exec.format,
      reportName: def.name,
      columns: exec.selected_columns,
      rows: exec.result_rows || [],
      metadata: {
        executionId: exec.id,
        executionMode: exec.execution_mode,
        timezone: exec.timezone,
        sourceDataAsOf: exec.source_data_as_of
      }
    });

    await reportPublisher.publish({
      type: REPORT_EVENT_TYPES.DOWNLOADED,
      aggregateId: exec.id,
      organizationId,
      actorId: user.id,
      correlationId,
      data: { id: exec.id, organization_id: organizationId, report_code: exec.report_code }
    });

    return {
      buffer: formatted.buffer,
      contentType: formatted.contentType,
      fileName: `${exec.report_code}-${exec.id.slice(0, 8)}.${formatted.ext}`
    };
  }

  // ---- Schedules ----
  async listSchedules(organizationId) {
    return ReportSchedule.findAll({
      where: { organization_id: organizationId },
      order: [['created_at', 'DESC']]
    });
  }

  async createSchedule(organizationId, payload, actorId, { correlationId } = {}) {
    const def = await this.getDefinitionByCode(organizationId, payload.reportCode);
    const nextRunAt = computeNextRunAt(payload.frequency, payload.runTime);
    const sched = await ReportSchedule.create({
      organization_id: organizationId,
      report_definition_id: def.id,
      report_code: def.report_code,
      name: payload.name,
      frequency: payload.frequency,
      run_time: payload.runTime,
      day_of_week: payload.dayOfWeek ?? null,
      day_of_month: payload.dayOfMonth ?? null,
      timezone: payload.timezone || config.defaultTimezone,
      format: payload.format,
      filters: payload.filters || {},
      recipient_user_ids:
        Array.isArray(payload.recipientUserIds) && payload.recipientUserIds.length > 0
          ? payload.recipientUserIds
          : [actorId],
      is_enabled: payload.isEnabled,
      next_run_at: nextRunAt,
      created_by: actorId
    });

    await reportPublisher.publish({
      type: REPORT_EVENT_TYPES.SCHEDULE_CREATED,
      aggregateType: 'report_schedule',
      aggregateId: sched.id,
      organizationId,
      actorId,
      correlationId,
      data: { id: sched.id, report_code: sched.report_code, timezone: sched.timezone }
    });

    return sched;
  }

  async updateSchedule(organizationId, id, payload, actorId, { correlationId } = {}) {
    const sched = await ReportSchedule.findOne({ where: { id, organization_id: organizationId } });
    if (!sched) throw new NotFoundError('Report schedule not found');
    const updates = {};
    if (payload.name !== undefined) updates.name = payload.name;
    if (payload.frequency !== undefined) updates.frequency = payload.frequency;
    if (payload.runTime !== undefined) updates.run_time = payload.runTime;
    if (payload.timezone !== undefined) updates.timezone = payload.timezone;
    if (payload.format !== undefined) updates.format = payload.format;
    if (payload.isEnabled !== undefined) updates.is_enabled = payload.isEnabled;
    if (payload.recipientUserIds !== undefined) updates.recipient_user_ids = payload.recipientUserIds;
    await sched.update(updates);

    await reportPublisher.publish({
      type: REPORT_EVENT_TYPES.SCHEDULE_UPDATED,
      aggregateType: 'report_schedule',
      aggregateId: sched.id,
      organizationId,
      actorId,
      correlationId,
      data: { id: sched.id, is_enabled: sched.is_enabled }
    });
    return sched;
  }

  async deleteSchedule(organizationId, id) {
    const sched = await ReportSchedule.findOne({ where: { id, organization_id: organizationId } });
    if (!sched) throw new NotFoundError('Report schedule not found');
    await sched.destroy();
    return { deleted: true, id };
  }

  async processDueSchedules(organizationId = null, { recipientPermissionVerifier } = {}) {
    const where = {
      is_enabled: true,
      next_run_at: { [Op.lte]: new Date() }
    };
    if (organizationId) where.organization_id = organizationId;
    const due = await ReportSchedule.findAll({ where });
    const executed = [];

    for (const sched of due) {
      const def = await this.getDefinitionByCode(sched.organization_id, sched.report_code);
      // Revalidate recipients at execution time
      const authorizedRecipients = [];
      for (const uid of sched.recipient_user_ids || []) {
        if (recipientPermissionVerifier) {
          const allowed = await recipientPermissionVerifier(sched.organization_id, uid, def.required_permissions);
          if (allowed) authorizedRecipients.push(uid);
        } else {
          authorizedRecipients.push(uid);
        }
      }

      if (authorizedRecipients.length === 0) {
        await sched.update({
          last_run_at: new Date(),
          last_run_status: 'FAILED_NO_AUTHORIZED_RECIPIENTS',
          next_run_at: computeNextRunAt(sched.frequency, sched.run_time)
        });
        continue;
      }

      const exec = await this.runReport(
        sched.organization_id,
        sched.report_code,
        {
          format: sched.format,
          executionMode: 'snapshot',
          timezone: sched.timezone,
          filters: sched.filters || {}
        },
        { id: sched.created_by, permissions: def.required_permissions },
        { scheduleId: sched.id }
      );

      await sched.update({
        last_run_at: new Date(),
        last_run_status: exec.status,
        next_run_at: computeNextRunAt(sched.frequency, sched.run_time)
      });

      await reportPublisher.publish({
        type: REPORT_EVENT_TYPES.SCHEDULE_EXECUTED,
        aggregateType: 'report_schedule',
        aggregateId: sched.id,
        organizationId: sched.organization_id,
        actorId: sched.created_by,
        data: {
          id: sched.id,
          execution_id: exec.id,
          report_code: sched.report_code,
          recipient_user_ids: authorizedRecipients
        }
      });

      executed.push({ scheduleId: sched.id, executionId: exec.id, authorizedRecipients });
    }

    return executed;
  }
}

export const reportService = new ReportService();
