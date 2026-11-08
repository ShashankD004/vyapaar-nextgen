import { organizationService } from '../services/organization.service.js';
import { settingsService } from '../services/settings.service.js';
import { sendSuccess } from '../utils/response.js';

export class OrganizationController {
  async create(req, res, next) {
    try {
      const result = await organizationService.createOrganization(
        req.user.id,
        req.body,
        req.correlationId
      );
      return sendSuccess(res, result, 201, 'Organization registered successfully');
    } catch (err) {
      next(err);
    }
  }

  async listMine(req, res, next) {
    try {
      const result = await organizationService.listUserOrganizations(req.user.id, req.query);
      return sendSuccess(
        res,
        result.organizations,
        200,
        'Organizations retrieved successfully',
        { pagination: result.pagination }
      );
    } catch (err) {
      next(err);
    }
  }

  async getById(req, res, next) {
    try {
      return sendSuccess(res, req.organization, 200, 'Organization details retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async update(req, res, next) {
    try {
      const result = await organizationService.updateOrganization(
        req.organization.id,
        req.body,
        req.correlationId
      );
      return sendSuccess(res, result, 200, 'Organization profile updated successfully');
    } catch (err) {
      next(err);
    }
  }

  async suspend(req, res, next) {
    try {
      const result = await organizationService.suspendOrganization(
        req.organization.id,
        req.body,
        req.correlationId
      );
      return sendSuccess(res, result, 200, 'Organization suspended successfully');
    } catch (err) {
      next(err);
    }
  }

  async reactivate(req, res, next) {
    try {
      const result = await organizationService.reactivateOrganization(
        req.organization.id,
        req.correlationId
      );
      return sendSuccess(res, result, 200, 'Organization reactivated successfully');
    } catch (err) {
      next(err);
    }
  }

  async getSettings(req, res, next) {
    try {
      const result = await settingsService.getSettings(req.organization.id);
      return sendSuccess(res, result, 200, 'Organization settings retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async updateSettings(req, res, next) {
    try {
      const result = await settingsService.updateSettings(req.organization.id, req.body);
      return sendSuccess(res, result, 200, 'Organization settings updated successfully');
    } catch (err) {
      next(err);
    }
  }
}

export const organizationController = new OrganizationController();

