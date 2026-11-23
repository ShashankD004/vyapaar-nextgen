import {
  CommunicationRequest,
  CommunicationDeliveryAttempt,
  CommunicationActivity,
  CommunicationTemplate
} from '../models/index.js';
import { Op } from 'sequelize';

export class RequestRepository {
  static async create(data, options = {}) {
    return CommunicationRequest.create(data, options);
  }

  static async findById(id, organizationId, options = {}) {
    return CommunicationRequest.findOne({
      where: { id, organization_id: organizationId },
      include: [
        { model: CommunicationDeliveryAttempt, as: 'attempts' },
        { model: CommunicationActivity, as: 'activities' },
        { model: CommunicationTemplate, as: 'template' }
      ],
      ...options
    });
  }

  static async findByReference(reference, organizationId, options = {}) {
    return CommunicationRequest.findOne({
      where: { communication_reference: reference, organization_id: organizationId },
      ...options
    });
  }

  static async findByIdempotencyKey(key, organizationId, options = {}) {
    if (!key) return null;
    return CommunicationRequest.findOne({
      where: { idempotency_key: key, organization_id: organizationId },
      ...options
    });
  }

  static async findByProviderMessageId(providerMessageId, options = {}) {
    return CommunicationRequest.findOne({
      where: { provider_message_id: providerMessageId },
      ...options
    });
  }

  static async list(organizationId, filters = {}, pagination = {}) {
    const where = { organization_id: organizationId };

    if (filters.channel) where.channel = filters.channel;
    if (filters.customerId) where.customer_id = filters.customerId;
    if (filters.status) where.communication_status = filters.status;
    if (filters.communicationType) where.communication_type = filters.communicationType;
    if (filters.search) {
      where[Op.or] = [
        { recipient_name: { [Op.like]: `%${filters.search}%` } },
        { recipient_address: { [Op.like]: `%${filters.search}%` } },
        { communication_reference: { [Op.like]: `%${filters.search}%` } }
      ];
    }

    const { page = 1, limit = 20, sortBy = 'created_at', sortOrder = 'DESC' } = pagination;
    const offset = (page - 1) * limit;

    return CommunicationRequest.findAndCountAll({
      where,
      limit,
      offset,
      order: [[sortBy, sortOrder]]
    });
  }

  static async update(id, organizationId, updates, options = {}) {
    const req = await CommunicationRequest.findOne({
      where: { id, organization_id: organizationId },
      ...options
    });
    if (!req) return null;
    return req.update(updates, options);
  }

  static async getDashboardMetrics(organizationId) {
    const totalRequests = await CommunicationRequest.count({ where: { organization_id: organizationId } });
    const queuedCount = await CommunicationRequest.count({ where: { organization_id: organizationId, communication_status: 'queued' } });
    const submittedCount = await CommunicationRequest.count({ where: { organization_id: organizationId, communication_status: 'submitted' } });
    const acceptedCount = await CommunicationRequest.count({ where: { organization_id: organizationId, communication_status: 'accepted_by_provider' } });
    const deliveredCount = await CommunicationRequest.count({ where: { organization_id: organizationId, communication_status: 'delivered' } });
    const failedCount = await CommunicationRequest.count({ where: { organization_id: organizationId, communication_status: 'failed' } });
    const suppressedCount = await CommunicationRequest.count({ where: { organization_id: organizationId, communication_status: 'suppressed' } });

    // By channel
    const emailCount = await CommunicationRequest.count({ where: { organization_id: organizationId, channel: 'email' } });
    const smsCount = await CommunicationRequest.count({ where: { organization_id: organizationId, channel: 'sms' } });
    const waCount = await CommunicationRequest.count({ where: { organization_id: organizationId, channel: 'whatsapp' } });

    return {
      totalRequests,
      queuedCount,
      submittedCount,
      acceptedCount,
      deliveredCount,
      failedCount,
      suppressedCount,
      channelBreakdown: {
        email: emailCount,
        sms: smsCount,
        whatsapp: waCount
      }
    };
  }
}
