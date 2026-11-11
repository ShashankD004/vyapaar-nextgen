import { Op } from 'sequelize';
import { Role, Permission, RolePermission, UserRoleAssignment } from '../models/index.js';
import { SYSTEM_ROLES } from '../constants/system-roles.js';

export class RoleRepository {
  async findById(id, options = {}) {
    return Role.findByPk(id, {
      include: options.includePermissions
        ? [{ model: Permission, as: 'permissions' }]
        : undefined,
      transaction: options.transaction
    });
  }

  async findByKey(organizationId, roleKey, options = {}) {
    // Custom role for org OR global system role
    const where = organizationId
      ? {
          role_key: roleKey,
          [Op.or]: [{ organization_id: organizationId }, { organization_id: null, is_system: true }]
        }
      : { role_key: roleKey, organization_id: null, is_system: true };

    return Role.findOne({
      where,
      include: options.includePermissions ? [{ model: Permission, as: 'permissions' }] : undefined,
      transaction: options.transaction
    });
  }

  async findCustomRoleByName(organizationId, displayName, excludeId = null, options = {}) {
    const where = {
      organization_id: organizationId,
      display_name: displayName,
      status: 'active'
    };
    if (excludeId) {
      where.id = { [Op.ne]: excludeId };
    }
    return Role.findOne({ where, transaction: options.transaction });
  }

  async listAvailableForOrg(
    organizationId,
    { status = 'active', isSystem, limit = 50, offset = 0 } = {},
    options = {}
  ) {
    const where = {
      [Op.or]: [{ organization_id: organizationId }, { organization_id: null, is_system: true }]
    };

    if (status) {
      where.status = status;
    }

    if (typeof isSystem === 'boolean') {
      where.is_system = isSystem;
    }

    const { count, rows } = await Role.findAndCountAll({
      where,
      include: [{ model: Permission, as: 'permissions' }],
      limit,
      offset,
      order: [
        ['is_system', 'DESC'],
        ['display_name', 'ASC']
      ],
      distinct: true,
      transaction: options.transaction
    });

    return { total: count, roles: rows };
  }

  async create(data, options = {}) {
    return Role.create(data, options);
  }

  async update(id, data, options = {}) {
    const record = await this.findById(id, options);
    if (!record) return null;
    return record.update(data, options);
  }

  async archive(id, options = {}) {
    return this.update(id, { status: 'archived' }, options);
  }

  async setRolePermissions(roleId, permissionIds, options = {}) {
    // Remove existing mappings
    await RolePermission.destroy({
      where: { role_id: roleId },
      transaction: options.transaction
    });

    // Bulk insert new mappings
    if (permissionIds && permissionIds.length > 0) {
      const records = permissionIds.map((pId) => ({
        role_id: roleId,
        permission_id: pId
      }));
      await RolePermission.bulkCreate(records, { transaction: options.transaction });
    }

    return this.findById(roleId, { includePermissions: true, transaction: options.transaction });
  }

  async isRoleActivelyAssigned(roleId, organizationId = null, options = {}) {
    const where = {
      role_id: roleId,
      status: 'active'
    };
    if (organizationId) {
      where.organization_id = organizationId;
    }
    const count = await UserRoleAssignment.count({ where, transaction: options.transaction });
    return count > 0;
  }

  async countRoleAssignments(roleId, organizationId = null, options = {}) {
    const where = {
      role_id: roleId,
      status: 'active'
    };
    if (organizationId) {
      where.organization_id = organizationId;
    }
    return UserRoleAssignment.count({ where, transaction: options.transaction });
  }

  /**
   * Seeds system role templates and default permission sets idempotently.
   */
  async seedSystemRoles(permissionMap, options = {}) {
    const results = [];
    for (const r of SYSTEM_ROLES) {
      let role = await Role.findOne({
        where: { organization_id: null, role_key: r.role_key },
        transaction: options.transaction
      });

      if (!role) {
        role = await Role.create(
          {
            organization_id: null,
            role_key: r.role_key,
            display_name: r.display_name,
            description: r.description,
            is_system: true,
            is_default: r.is_default,
            is_protected: r.is_protected,
            status: 'active'
          },
          options
        );
      }

      // Map permissions
      const permIds = r.permissions
        .map((key) => permissionMap.get(key))
        .filter(Boolean);

      for (const pId of permIds) {
        await RolePermission.findOrCreate({
          where: { role_id: role.id, permission_id: pId },
          defaults: { role_id: role.id, permission_id: pId },
          transaction: options.transaction
        });
      }

      results.push(role);
    }
    return results;
  }
}

export const roleRepository = new RoleRepository();
