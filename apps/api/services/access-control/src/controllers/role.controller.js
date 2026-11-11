import { roleService } from '../services/role.service.js';
import { sendSuccess } from '../utils/response.js';

export class RoleController {
  async list(req, res, next) {
    try {
      const result = await roleService.listRoles(req.organizationId, req.query);
      return sendSuccess(res, result.roles, 200, 'Roles retrieved successfully', {
        pagination: result.pagination
      });
    } catch (err) {
      next(err);
    }
  }

  async getById(req, res, next) {
    try {
      const role = await roleService.getRole(req.organizationId, req.params.roleId);
      return sendSuccess(res, role, 200, 'Role details retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async create(req, res, next) {
    try {
      const role = await roleService.createCustomRole(
        req.organizationId,
        req.user,
        req.body,
        req.correlationId
      );
      return sendSuccess(res, role, 201, 'Custom role created successfully');
    } catch (err) {
      next(err);
    }
  }

  async update(req, res, next) {
    try {
      const updated = await roleService.updateCustomRole(
        req.organizationId,
        req.params.roleId,
        req.user,
        req.body,
        req.correlationId
      );
      return sendSuccess(res, updated, 200, 'Custom role updated successfully');
    } catch (err) {
      next(err);
    }
  }

  async replacePermissions(req, res, next) {
    try {
      const updated = await roleService.replaceRolePermissions(
        req.organizationId,
        req.params.roleId,
        req.user,
        req.body,
        req.correlationId
      );
      return sendSuccess(res, updated, 200, 'Role permissions replaced successfully');
    } catch (err) {
      next(err);
    }
  }

  async archive(req, res, next) {
    try {
      const archived = await roleService.archiveCustomRole(
        req.organizationId,
        req.params.roleId,
        req.user,
        req.correlationId
      );
      return sendSuccess(res, archived, 200, 'Custom role archived successfully');
    } catch (err) {
      next(err);
    }
  }
}

export const roleController = new RoleController();
