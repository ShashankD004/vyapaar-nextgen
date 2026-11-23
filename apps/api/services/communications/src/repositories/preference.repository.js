import { CustomerCommunicationPreference } from '../models/CustomerCommunicationPreference.js';

export class PreferenceRepository {
  static async findPreference(organizationId, customerId, channel, category = 'transactional', options = {}) {
    return CustomerCommunicationPreference.findOne({
      where: {
        organization_id: organizationId,
        customer_id: customerId,
        channel,
        communication_category: category
      },
      ...options
    });
  }

  static async listByCustomer(organizationId, customerId, options = {}) {
    return CustomerCommunicationPreference.findAll({
      where: {
        organization_id: organizationId,
        customer_id: customerId
      },
      ...options
    });
  }

  static async upsertPreference(organizationId, customerId, channel, data, options = {}) {
    const category = data.communication_category || 'transactional';
    const existing = await this.findPreference(organizationId, customerId, channel, category, options);

    if (existing) {
      return existing.update(data, options);
    }

    return CustomerCommunicationPreference.create({
      organization_id: organizationId,
      customer_id: customerId,
      channel,
      communication_category: category,
      ...data
    }, options);
  }
}
