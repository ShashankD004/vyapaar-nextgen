import { Op } from 'sequelize';
import { ExportJob } from '../models/index.js';

export class ExportRepository {
  async findByIdAndOrg(id, organizationId) {
    return ExportJob.findOne({ where: { id, organization_id: organizationId } });
  }

  async findByIdempotencyKey(idempotencyKey, organizationId) {
    if (!idempotencyKey) return null;
    return ExportJob.findOne({
      where: { idempotency_key: idempotencyKey, organization_id: organizationId }
    });
  }

  async countActiveByOrg(organizationId) {
    return ExportJob.count({
      where: {
        organization_id: organizationId,
        status: { [Op.in]: ['QUEUED', 'PROCESSING'] }
      }
    });
  }

  async list(organizationId, { requestedBy, exportType, status, format, page = 1, limit = 20 } = {}) {
    const where = { organization_id: organizationId };
    if (requestedBy) where.requested_by = requestedBy;
    if (exportType) where.export_type = exportType;
    if (status) where.status = status;
    if (format) where.format = format;

    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
    const offset = (safePage - 1) * safeLimit;

    const { count, rows } = await ExportJob.findAndCountAll({
      where,
      limit: safeLimit,
      offset,
      order: [['created_at', 'DESC']]
    });

    return {
      items: rows,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / safeLimit))
      }
    };
  }
}

export const exportRepository = new ExportRepository();
