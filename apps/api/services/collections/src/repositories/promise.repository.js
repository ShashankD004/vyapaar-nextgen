import { Op } from 'sequelize';
import { CollectionPromise } from '../models/index.js';

export class PromiseRepository {
  static async createPromise(promiseData, options = {}) {
    return CollectionPromise.create(promiseData, options);
  }

  static async findById(id, organizationId, options = {}) {
    return CollectionPromise.findOne({
      where: { id, organization_id: organizationId },
      ...options
    });
  }

  static async listPromises(organizationId, filters = {}, pagination = {}) {
    const where = { organization_id: organizationId };

    if (filters.caseId) where.collection_case_id = filters.caseId;
    if (filters.customerId) where.customer_id = filters.customerId;
    if (filters.invoiceId) where.invoice_id = filters.invoiceId;
    if (filters.status) where.promise_status = filters.status;

    const todayStr = new Date().toISOString().split('T')[0];
    if (filters.dueToday) {
      where.promised_payment_date = todayStr;
      where.promise_status = 'pending';
    }
    if (filters.upcoming) {
      where.promised_payment_date = { [Op.gt]: todayStr };
      where.promise_status = 'pending';
    }
    if (filters.broken) {
      where.promise_status = 'broken';
    }

    const page = Math.max(1, parseInt(pagination.page || 1, 10));
    const limit = Math.min(100, Math.max(1, parseInt(pagination.limit || 20, 10)));
    const offset = (page - 1) * limit;

    const { count, rows } = await CollectionPromise.findAndCountAll({
      where,
      limit,
      offset,
      order: [['promised_payment_date', 'ASC']]
    });

    return {
      promises: rows,
      pagination: {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: page,
        limit
      }
    };
  }

  static async updatePromise(id, organizationId, updateData, options = {}) {
    const p = await this.findById(id, organizationId, options);
    if (!p) return null;
    return p.update(updateData, options);
  }

  static async countBrokenPromisesForCustomer(organizationId, customerId, options = {}) {
    return CollectionPromise.count({
      where: {
        organization_id: organizationId,
        customer_id: customerId,
        promise_status: 'broken'
      },
      ...options
    });
  }

  static async findPendingPromisesPassedDue(organizationId = null, asOfDate = new Date(), options = {}) {
    const dateStr = asOfDate.toISOString().split('T')[0];
    const where = {
      promise_status: 'pending',
      promised_payment_date: { [Op.lt]: dateStr }
    };
    if (organizationId) {
      where.organization_id = organizationId;
    }
    return CollectionPromise.findAll({ where, ...options });
  }
}
