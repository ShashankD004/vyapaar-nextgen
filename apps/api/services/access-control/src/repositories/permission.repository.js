import { Op } from 'sequelize';
import { Permission } from '../models/index.js';
import { PERMISSION_CATALOGUE } from '../constants/permissions.js';

export class PermissionRepository {
  async listAll(options = {}) {
    return Permission.findAll({
      order: [['module', 'ASC'], ['action', 'ASC']],
      transaction: options.transaction
    });
  }

  async findByKey(permissionKey, options = {}) {
    return Permission.findOne({
      where: { permission_key: permissionKey },
      transaction: options.transaction
    });
  }

  async findByKeys(keys, options = {}) {
    if (!keys || keys.length === 0) return [];
    return Permission.findAll({
      where: {
        permission_key: { [Op.in]: keys }
      },
      transaction: options.transaction
    });
  }

  async countAll(options = {}) {
    return Permission.count({ transaction: options.transaction });
  }

  async create(data, options = {}) {
    return Permission.create(data, options);
  }

  /**
   * Seeds or synchronizes the master permission catalogue idempotently.
   */
  async seedCatalogue(options = {}) {
    const results = [];
    for (const p of PERMISSION_CATALOGUE) {
      const [record] = await Permission.findOrCreate({
        where: { permission_key: p.permission_key },
        defaults: {
          permission_key: p.permission_key,
          module: p.module,
          action: p.action,
          description: p.description,
          resource_type: p.resource_type,
          is_system: true
        },
        transaction: options.transaction
      });
      results.push(record);
    }
    return results;
  }
}

export const permissionRepository = new PermissionRepository();
