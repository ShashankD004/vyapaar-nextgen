import { Op } from 'sequelize';
import { Organization, OrganizationMember, OrganizationSettings } from '../models/index.js';

export class OrganizationRepository {
  async create(data, options = {}) {
    return Organization.create(data, options);
  }

  async findById(id, options = {}) {
    return Organization.findByPk(id, {
      include: options.includeSettings
        ? [{ model: OrganizationSettings, as: 'settings' }]
        : undefined,
      transaction: options.transaction
    });
  }

  async findByCode(organizationCode, options = {}) {
    return Organization.findOne({
      where: { organization_code: organizationCode.toLowerCase().trim() },
      transaction: options.transaction
    });
  }

  async existsByCode(organizationCode, excludeId = null, options = {}) {
    const where = { organization_code: organizationCode.toLowerCase().trim() };
    if (excludeId) {
      where.id = { [Op.ne]: excludeId };
    }
    const count = await Organization.count({ where, transaction: options.transaction });
    return count > 0;
  }

  async listByUser(userId, { status, limit = 20, offset = 0 } = {}, options = {}) {
    const memberWhere = { user_id: userId };
    if (status) {
      memberWhere.membership_status = status;
    } else {
      memberWhere.membership_status = { [Op.ne]: 'removed' };
    }

    const { count, rows } = await OrganizationMember.findAndCountAll({
      where: memberWhere,
      include: [
        {
          model: Organization,
          as: 'organization',
          include: [{ model: OrganizationSettings, as: 'settings' }]
        }
      ],
      limit,
      offset,
      order: [['created_at', 'DESC']],
      transaction: options.transaction
    });

    return {
      total: count,
      organizations: rows.map((m) => {
        const orgJson = m.organization ? m.organization.toJSON() : null;
        if (orgJson) {
          orgJson.current_user_role = m.membership_role;
          orgJson.current_user_status = m.membership_status;
        }
        return orgJson;
      }).filter(Boolean)
    };
  }

  async update(id, data, options = {}) {
    const record = await this.findById(id, options);
    if (!record) return null;
    return record.update(data, options);
  }

  async updateStatus(id, status, options = {}) {
    return this.update(id, { status }, options);
  }
}

export const organizationRepository = new OrganizationRepository();
