import { Op } from 'sequelize';
import { UnitOfMeasurement } from '../models/UnitOfMeasurement.js';

export class UnitRepository {
  async findAccessibleById(id, organizationId, options = {}) {
    return UnitOfMeasurement.findOne({
      where: {
        id,
        [Op.or]: [
          { organization_id: organizationId },
          { organization_id: null, is_system: true }
        ]
      },
      ...options
    });
  }

  async findByCodeInScope(code, organizationId, options = {}) {
    return UnitOfMeasurement.findOne({
      where: {
        code: String(code).trim().toUpperCase(),
        [Op.or]: [
          { organization_id: organizationId },
          { organization_id: null, is_system: true }
        ]
      },
      ...options
    });
  }

  async listAccessible(organizationId, { includeArchived = false } = {}) {
    const where = {
      [Op.or]: [
        { organization_id: organizationId },
        { organization_id: null, is_system: true }
      ]
    };
    if (!includeArchived) {
      where.status = 'active';
    }
    return UnitOfMeasurement.findAll({
      where,
      order: [
        ['is_system', 'DESC'],
        ['code', 'ASC']
      ]
    });
  }

  async create(data, options = {}) {
    return UnitOfMeasurement.create(data, options);
  }
}

export const unitRepository = new UnitRepository();
