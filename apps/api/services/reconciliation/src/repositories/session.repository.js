import { ReconciliationSession, ReconciliationMatch, ReconciliationException } from '../models/index.js';
import { Op } from 'sequelize';

export class SessionRepository {
  static async create(data, transaction = null) {
    return ReconciliationSession.create(data, { transaction });
  }

  static async findById(id, organizationId, transaction = null) {
    return ReconciliationSession.findOne({
      where: { id, organization_id: organizationId },
      include: [
        { association: 'matches' },
        { association: 'exceptions' }
      ],
      transaction
    });
  }

  static async list(organizationId, filters = {}, pagination = {}, transaction = null) {
    const where = { organization_id: organizationId };

    if (filters.bankAccountId) {
      where.bank_account_id = filters.bankAccountId;
    }
    if (filters.status) {
      where.reconciliation_status = filters.status;
    }

    const limit = Math.min(Math.max(parseInt(pagination.limit, 10) || 20, 1), 100);
    const page = Math.max(parseInt(pagination.page, 10) || 1, 1);
    const offset = (page - 1) * limit;

    const { count, rows } = await ReconciliationSession.findAndCountAll({
      where,
      limit,
      offset,
      order: [['created_at', 'DESC']],
      transaction
    });

    return {
      sessions: rows,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit)
      }
    };
  }

  static async update(id, organizationId, data, transaction = null) {
    const session = await this.findById(id, organizationId, transaction);
    if (!session) return null;
    return session.update(data, { transaction });
  }
}
