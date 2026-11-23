import { CommunicationDeliveryAttempt } from '../models/CommunicationDeliveryAttempt.js';

export class DeliveryAttemptRepository {
  static async create(data, options = {}) {
    return CommunicationDeliveryAttempt.create(data, options);
  }

  static async listByCommunication(communicationId, organizationId, options = {}) {
    return CommunicationDeliveryAttempt.findAll({
      where: { communication_id: communicationId, organization_id: organizationId },
      order: [['attempt_number', 'ASC']],
      ...options
    });
  }
}
