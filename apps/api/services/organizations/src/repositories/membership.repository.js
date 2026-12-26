import { Op } from 'sequelize';
import { OrganizationMember } from '../models/index.js';

export class MembershipRepository {
  async create(data, options = {}) {
    return OrganizationMember.create(data, options);
  }

  async findById(id, options = {}) {
    return OrganizationMember.findByPk(id, options);
  }

  async findByOrgAndUser(organizationId, userId, options = {}) {
    return OrganizationMember.findOne({
      where: {
        organization_id: organizationId,
        user_id: userId
      },
      transaction: options.transaction
    });
  }

  async findOwnedByUser(userId, options = {}) {
    return OrganizationMember.findOne({
      where: {
        user_id: userId,
        membership_role: 'owner',
        membership_status: { [Op.ne]: 'removed' }
      },
      transaction: options.transaction
    });
  }

  async listMembers(organizationId, { status, role, limit = 20, offset = 0 } = {}, options = {}) {
    const where = { organization_id: organizationId };
    if (status) {
      where.membership_status = status;
    } else {
      where.membership_status = { [Op.ne]: 'removed' };
    }
    if (role) {
      where.membership_role = role;
    }

    const { count, rows } = await OrganizationMember.findAndCountAll({
      where,
      limit,
      offset,
      order: [['created_at', 'ASC']],
      transaction: options.transaction
    });

    return { total: count, members: rows };
  }

  async countActiveOwners(organizationId, options = {}) {
    return OrganizationMember.count({
      where: {
        organization_id: organizationId,
        membership_role: 'owner',
        membership_status: 'active'
      },
      transaction: options.transaction
    });
  }

  async update(id, data, options = {}) {
    const record = await this.findById(id, options);
    if (!record) return null;
    return record.update(data, options);
  }

  async updateRole(id, role, options = {}) {
    return this.update(id, { membership_role: role }, options);
  }

  async updateStatus(id, status, options = {}) {
    return this.update(id, { membership_status: status }, options);
  }

  async delete(id, options = {}) {
    return OrganizationMember.destroy({
      where: { id },
      transaction: options.transaction
    });
  }
}

export const membershipRepository = new MembershipRepository();
