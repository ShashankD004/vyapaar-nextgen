import { CustomerAddress } from '../models/CustomerAddress.js';

export class AddressRepository {
  async create(data, options = {}) {
    return CustomerAddress.create(data, options);
  }

  async findById(id, options = {}) {
    return CustomerAddress.findByPk(id, options);
  }

  async findByCustomer(organizationId, customerId, options = {}) {
    return CustomerAddress.findAll({
      where: {
        organization_id: organizationId,
        customer_id: customerId
      },
      order: [
        ['is_default', 'DESC'],
        ['created_at', 'ASC']
      ],
      transaction: options.transaction
    });
  }

  async update(address, data, options = {}) {
    return address.update(data, options);
  }

  async delete(address, options = {}) {
    return address.destroy(options);
  }

  async clearDefaultFlags(organizationId, customerId, addressType, options = {}) {
    return CustomerAddress.update(
      { is_default: false },
      {
        where: {
          organization_id: organizationId,
          customer_id: customerId,
          address_type: addressType,
          is_default: true
        },
        transaction: options.transaction
      }
    );
  }
}

export const addressRepository = new AddressRepository();
