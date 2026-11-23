import { Op } from 'sequelize';
import { CollectionDispute } from '../models/index.js';

export class DisputeRepository {
  static async createDispute(disputeData, options = {}) {
    return CollectionDispute.create(disputeData, options);
  }

  static async findById(id, organizationId, options = {}) {
    return CollectionDispute.findOne({
      where: { id, organization_id: organizationId },
      ...options
    });
  }

  static async listDisputes(organizationId, filters = {}, pagination = {}) {
    const where = { organization_id: organizationId };

    if (filters.caseId) where.collection_case_id = filters.caseId;
    if (filters.customerId) where.customer_id = filters.customerId;
    if (filters.invoiceId) where.invoice_id = filters.invoiceId;
    if (filters.status) where.dispute_status = filters.status;
    if (filters.type) where.dispute_type = filters.type;
    if (filters.assignedTo) where.assigned_to = filters.assignedTo;

    const page = Math.max(1, parseInt(pagination.page || 1, 10));
    const limit = Math.min(100, Math.max(1, parseInt(pagination.limit || 20, 10)));
    const offset = (page - 1) * limit;

    const { count, rows } = await CollectionDispute.findAndCountAll({
      where,
      limit,
      offset,
      order: [['opened_at', 'DESC']]
    });

    return {
      disputes: rows,
      pagination: {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: page,
        limit
      }
    };
  }

  static async updateDispute(id, organizationId, updateData, options = {}) {
    const d = await this.findById(id, organizationId, options);
    if (!d) return null;
    return d.update(updateData, options);
  }

  static async countActiveDisputesForCustomer(organizationId, customerId, options = {}) {
    return CollectionDispute.count({
      where: {
        organization_id: organizationId,
        customer_id: customerId,
        dispute_status: {
          [Op.in]: ['open', 'under_review', 'awaiting_customer', 'awaiting_internal_team']
        }
      },
      ...options
    });
  }
}
