import { CustomerNote } from '../models/CustomerNote.js';

export class NoteRepository {
  async create(data, options = {}) {
    return CustomerNote.create(data, options);
  }

  async listByCustomer(organizationId, customerId, options = {}) {
    return CustomerNote.findAll({
      where: {
        organization_id: organizationId,
        customer_id: customerId
      },
      order: [['created_at', 'DESC']],
      transaction: options.transaction
    });
  }
}

export const noteRepository = new NoteRepository();
