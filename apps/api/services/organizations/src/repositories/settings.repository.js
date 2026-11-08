import { OrganizationSettings } from '../models/index.js';

export class SettingsRepository {
  async create(data, options = {}) {
    return OrganizationSettings.create(data, options);
  }

  async findByOrgId(organizationId, options = {}) {
    return OrganizationSettings.findOne({
      where: { organization_id: organizationId },
      transaction: options.transaction
    });
  }

  async update(organizationId, data, options = {}) {
    const record = await this.findByOrgId(organizationId, options);
    if (!record) return null;
    return record.update(data, options);
  }
}

export const settingsRepository = new SettingsRepository();
