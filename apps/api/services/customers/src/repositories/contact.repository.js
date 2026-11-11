import { CustomerContact } from '../models/CustomerContact.js';

export class ContactRepository {
  async create(data, options = {}) {
    return CustomerContact.create(data, options);
  }

  async findById(id, options = {}) {
    return CustomerContact.findByPk(id, options);
  }

  async findByCustomer(organizationId, customerId, options = {}) {
    return CustomerContact.findAll({
      where: {
        organization_id: organizationId,
        customer_id: customerId
      },
      order: [
        ['is_primary', 'DESC'],
        ['created_at', 'ASC']
      ],
      transaction: options.transaction
    });
  }

  async update(contact, data, options = {}) {
    return contact.update(data, options);
  }

  async delete(contact, options = {}) {
    return contact.destroy(options);
  }

  async clearPrimaryFlags(organizationId, customerId, options = {}) {
    return CustomerContact.update(
      { is_primary: false },
      {
        where: {
          organization_id: organizationId,
          customer_id: customerId,
          is_primary: true
        },
        transaction: options.transaction
      }
    );
  }

  async setPrimaryContact(organizationId, customerId, contactId, options = {}) {
    await this.clearPrimaryFlags(organizationId, customerId, options);
    const contact = await this.findById(contactId, options);
    if (contact) {
      return contact.update({ is_primary: true }, options);
    }
    return null;
  }
}

export const contactRepository = new ContactRepository();
