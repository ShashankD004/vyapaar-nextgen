import { ReconciliationException } from '../models/index.js';
import { Op } from 'sequelize';

export class ExceptionRepository {
  static async create(data, transaction = null) {
    return ReconciliationException.create(data, { transaction });
  }

  static async findById(id, organizationId, transaction = null) {
    return ReconciliationException.findOne({
      where: { id, organization_id: organizationId },
      include: [{ association: 'transaction' }],
      transaction
    });
  }

  static async list(organizationId, filters = {}, pagination = {}, transaction = null) {
    const where = { organization_id: organizationId };

    if (filters.resolutionStatus) {
      where.resolution_status = filters.resolutionStatus;
    }
    if (filters.severity) {
      where.severity = filters.severity;
    }
    if (filters.exceptionType) {
      where.exception_type = filters.exceptionType;
    }
    if (filters.sessionId) {
      where.reconciliation_session_id = filters.sessionId;
    }

    const limit = Math.min(Math.max(parseInt(pagination.limit, 10) || 50, 1), 200);
    const page = Math.max(parseInt(pagination.page, 10) || 1, 1);
    const offset = (page - 1) * limit;

    const { count, rows } = await ReconciliationException.findAndCountAll({
      where,
      limit,
      offset,
      order: [['created_at', 'DESC']],
      include: [{ association: 'transaction' }],
      transaction
    });

    return {
      exceptions: rows,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit)
      }
    };
  }

  static async update(id, organizationId, data, transaction = null) {
    const exception = await this.findById(id, organizationId, transaction);
    if (!exception) return null;
    return exception.update(data, { transaction });
  }
}
