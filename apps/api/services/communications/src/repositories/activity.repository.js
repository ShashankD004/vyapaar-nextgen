import { CommunicationActivity } from '../models/CommunicationActivity.js';

export class ActivityRepository {
  static async log(data, options = {}) {
    return CommunicationActivity.create({
      created_at: new Date(),
      ...data
    }, options);
  }

  static async listByCommunication(communicationId, organizationId, options = {}) {
    return CommunicationActivity.findAll({
      where: { communication_id: communicationId, organization_id: organizationId },
      order: [['created_at', 'ASC']],
      ...options
    });
  }

  static async listByCustomer(customerId, organizationId, options = {}) {
    return CommunicationActivity.findAll({
      where: { customer_id: customerId, organization_id: organizationId },
      order: [['created_at', 'DESC']],
      ...options
    });
  }
}
