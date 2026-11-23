import { Op } from 'sequelize';
import { CollectionCase, CollectionTask, CollectionActivity, CollectionPromise, CollectionDispute, CollectionCaseHistory } from '../models/index.js';

export class CaseRepository {
  static async createCase(caseData, options = {}) {
    return CollectionCase.create(caseData, options);
  }

  static async findById(id, organizationId, options = {}) {
    return CollectionCase.findOne({
      where: { id, organization_id: organizationId },
      include: options.includeDetails
        ? [
            { model: CollectionTask, as: 'tasks' },
            { model: CollectionActivity, as: 'activities' },
            { model: CollectionPromise, as: 'promises' },
            { model: CollectionDispute, as: 'disputes' },
            { model: CollectionCaseHistory, as: 'history' }
          ]
        : [],
      ...options
    });
  }

  static async findActiveCaseForScope(organizationId, customerId, invoiceId = null, options = {}) {
    const where = {
      organization_id: organizationId,
      customer_id: customerId,
      case_status: {
        [Op.notIn]: ['resolved', 'closed']
      }
    };
    if (invoiceId) {
      where.invoice_id = invoiceId;
    }
    return CollectionCase.findOne({ where, ...options });
  }

  static async listCases(organizationId, filters = {}, pagination = {}) {
    const where = { organization_id: organizationId };

    if (filters.customerId) where.customer_id = filters.customerId;
    if (filters.invoiceId) where.invoice_id = filters.invoiceId;
    if (filters.status) where.case_status = filters.status;
    if (filters.priority) where.priority = filters.priority;
    if (filters.collectorId) where.assigned_collector_id = filters.collectorId;
    if (filters.caseType) where.case_type = filters.caseType;

    if (filters.search) {
      where[Op.or] = [
        { case_reference: { [Op.like]: `%${filters.search}%` } },
        { assigned_collector_name: { [Op.like]: `%${filters.search}%` } }
      ];
    }

    const page = Math.max(1, parseInt(pagination.page || 1, 10));
    const limit = Math.min(100, Math.max(1, parseInt(pagination.limit || 20, 10)));
    const offset = (page - 1) * limit;

    const { count, rows } = await CollectionCase.findAndCountAll({
      where,
      limit,
      offset,
      order: [['opened_at', 'DESC']]
    });

    return {
      cases: rows,
      pagination: {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: page,
        limit
      }
    };
  }

  static async updateCase(id, organizationId, updateData, options = {}) {
    const c = await this.findById(id, organizationId, options);
    if (!c) return null;
    return c.update(updateData, options);
  }

  static async recordHistory(historyData, options = {}) {
    return CollectionCaseHistory.create(historyData, options);
  }
}
