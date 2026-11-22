import { ReconciliationMatch } from '../models/index.js';
import { Op } from 'sequelize';

export class MatchingRepository {
  static async create(data, transaction = null) {
    return ReconciliationMatch.create(data, { transaction });
  }

  static async findById(id, organizationId, transaction = null) {
    return ReconciliationMatch.findOne({
      where: { id, organization_id: organizationId },
      include: [{ association: 'transaction' }],
      transaction
    });
  }

  static async findByTransactionId(bankTransactionId, organizationId, transaction = null) {
    return ReconciliationMatch.findAll({
      where: {
        bank_transaction_id: bankTransactionId,
        organization_id: organizationId,
        match_status: { [Op.ne]: 'rejected' }
      },
      transaction
    });
  }

  static async findByPaymentId(paymentId, organizationId, transaction = null) {
    return ReconciliationMatch.findAll({
      where: {
        payment_id: paymentId,
        organization_id: organizationId,
        match_status: { [Op.ne]: 'rejected' }
      },
      transaction
    });
  }

  static async list(organizationId, filters = {}, pagination = {}, transaction = null) {
    const where = { organization_id: organizationId };

    if (filters.matchStatus) {
      where.match_status = filters.matchStatus;
    }
    if (filters.matchType) {
      where.match_type = filters.matchType;
    }
    if (filters.sessionId) {
      where.reconciliation_session_id = filters.sessionId;
    }

    const limit = Math.min(Math.max(parseInt(pagination.limit, 10) || 50, 1), 200);
    const page = Math.max(parseInt(pagination.page, 10) || 1, 1);
    const offset = (page - 1) * limit;

    const { count, rows } = await ReconciliationMatch.findAndCountAll({
      where,
      limit,
      offset,
      order: [['matched_at', 'DESC']],
      include: [{ association: 'transaction' }],
      transaction
    });

    return {
      matches: rows,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit)
      }
    };
  }

  static async update(id, organizationId, data, transaction = null) {
    const match = await this.findById(id, organizationId, transaction);
    if (!match) return null;
    return match.update(data, { transaction });
  }
}
