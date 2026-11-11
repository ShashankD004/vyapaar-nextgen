import { CustomerTag, CustomerTagAssignment } from '../models/index.js';

export class TagRepository {
  async create(data, options = {}) {
    return CustomerTag.create(data, options);
  }

  async findById(id, options = {}) {
    return CustomerTag.findByPk(id, options);
  }

  async findByName(organizationId, tagName, options = {}) {
    return CustomerTag.findOne({
      where: {
        organization_id: organizationId,
        tag_name: tagName.trim()
      },
      transaction: options.transaction
    });
  }

  async listByOrg(organizationId, options = {}) {
    return CustomerTag.findAll({
      where: { organization_id: organizationId },
      order: [['tag_name', 'ASC']],
      transaction: options.transaction
    });
  }

  async update(tag, data, options = {}) {
    return tag.update(data, options);
  }

  async delete(tag, options = {}) {
    return tag.destroy(options);
  }

  async assign(organizationId, customerId, tagId, options = {}) {
    const [assignment] = await CustomerTagAssignment.findOrCreate({
      where: {
        organization_id: organizationId,
        customer_id: customerId,
        tag_id: tagId
      },
      defaults: {
        organization_id: organizationId,
        customer_id: customerId,
        tag_id: tagId
      },
      transaction: options.transaction
    });
    return assignment;
  }

  async removeAssignment(organizationId, customerId, tagId, options = {}) {
    return CustomerTagAssignment.destroy({
      where: {
        organization_id: organizationId,
        customer_id: customerId,
        tag_id: tagId
      },
      transaction: options.transaction
    });
  }
}

export const tagRepository = new TagRepository();
