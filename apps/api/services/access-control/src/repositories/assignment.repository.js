import { Op } from 'sequelize';
import { UserRoleAssignment, Role, Permission } from '../models/index.js';
import { SYSTEM_ROLE_KEYS } from '../constants/system-roles.js';

export class AssignmentRepository {
  async create(data, options = {}) {
    return UserRoleAssignment.create(data, options);
  }

  async findById(id, options = {}) {
    return UserRoleAssignment.findByPk(id, {
      include: options.includeRole
        ? [{ model: Role, as: 'role', include: [{ model: Permission, as: 'permissions' }] }]
        : undefined,
      transaction: options.transaction
    });
  }

  async findActiveAssignment(organizationId, userId, roleId, options = {}) {
    return UserRoleAssignment.findOne({
      where: {
        organization_id: organizationId,
        user_id: userId,
        role_id: roleId,
        status: 'active'
      },
      include: [{ model: Role, as: 'role' }],
      transaction: options.transaction
    });
  }

  async listUserActiveAssignments(organizationId, userId, options = {}) {
    return UserRoleAssignment.findAll({
      where: {
        organization_id: organizationId,
        user_id: userId,
        status: 'active'
      },
      include: [
        {
          model: Role,
          as: 'role',
          where: { status: 'active' },
          include: [{ model: Permission, as: 'permissions' }]
        }
      ],
      order: [['assigned_at', 'ASC']],
      transaction: options.transaction
    });
  }

  async listAssignments(
    organizationId,
    { userId, roleId, status = 'active', limit = 50, offset = 0 } = {},
    options = {}
  ) {
    const where = { organization_id: organizationId };
    if (userId) {
      where.user_id = userId;
    }
    if (roleId) {
      where.role_id = roleId;
    }
    if (status) {
      where.status = status;
    }

    const { count, rows } = await UserRoleAssignment.findAndCountAll({
      where,
      include: [
        {
          model: Role,
          as: 'role',
          include: [{ model: Permission, as: 'permissions' }]
        }
      ],
      limit,
      offset,
      order: [['assigned_at', 'DESC']],
      transaction: options.transaction
    });

    return { total: count, assignments: rows };
  }

  async revoke(id, options = {}) {
    const record = await this.findById(id, options);
    if (!record) return null;
    return record.update(
      {
        status: 'revoked',
        revoked_at: new Date()
      },
      options
    );
  }

  async countActiveOwners(organizationId, options = {}) {
    return UserRoleAssignment.count({
      where: {
        organization_id: organizationId,
        status: 'active'
      },
      include: [
        {
          model: Role,
          as: 'role',
          where: {
            role_key: SYSTEM_ROLE_KEYS.BUSINESS_OWNER,
            status: 'active'
          }
        }
      ],
      distinct: true,
      col: 'user_id',
      transaction: options.transaction
    });
  }
}

export const assignmentRepository = new AssignmentRepository();
