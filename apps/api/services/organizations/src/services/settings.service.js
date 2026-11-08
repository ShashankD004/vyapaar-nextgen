import { settingsRepository } from '../repositories/settings.repository.js';
import { validateUpdateSettings } from '../validators/organization.validator.js';
import { NotFoundError } from '@vyapaar/shared';

export class SettingsService {
  async getSettings(organizationId) {
    const settings = await settingsRepository.findByOrgId(organizationId);
    if (!settings) {
      throw new NotFoundError('Organization settings not found');
    }
    return settings;
  }

  async updateSettings(organizationId, payload) {
    const validated = validateUpdateSettings(payload);

    const existing = await settingsRepository.findByOrgId(organizationId);
    if (!existing) {
      throw new NotFoundError('Organization settings not found');
    }

    const updated = await settingsRepository.update(organizationId, validated);
    return updated;
  }
}

export const settingsService = new SettingsService();

