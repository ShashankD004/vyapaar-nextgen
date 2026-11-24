import { userRoleService } from '../services/user-role.service.js';
import { sendSuccess } from '../utils/response.js';

export class AssignmentController {
  async assign(req, res, next) {
    try {
      const assignment = await userRoleService.assignRole(
        req.organizationId,
        req.user,
        req.body,
        req.correlationId
      );
      return sendSuccess(res, assignment, 201, 'Role assigned to user successfully');
    } catch (err) {
      next(err);
    }
  }

  async revoke(req, res, next) {
    try {
      const revoked = await userRoleService.revokeRoleAssignment(
        req.organizationId,
        req.user,
        req.params.assignmentId,
        req.correlationId
      );
      return sendSuccess(res, revoked, 200, 'Role assignment revoked successfully');
    } catch (err) {
      next(err);
    }
  }

  async listUserRoles(req, res, next) {
    try {
      const roles = await userRoleService.listUserRoles(req.organizationId, req.params.userId);
      return sendSuccess(res, roles, 200, 'User role assignments retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async replaceUserRoles(req, res, next) {
    try {
      const assignments = await userRoleService.replaceUserRoles(
        req.organizationId,
        req.user,
        req.params.userId,
        req.body,
        req.correlationId
      );
      return sendSuccess(res, assignments, 200, 'User roles synchronized successfully');
    } catch (err) {
      next(err);
    }
  }

  async listOrganizationMembers(req, res, next) {
    try {
      const members = await userRoleService.listOrganizationMembers(req.organizationId);
      return sendSuccess(res, members, 200, 'Organization members and roles retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async getEffectiveAccess(req, res, next) {
    try {
      const access = await userRoleService.getEffectiveAccess(req.organizationId, req.user.id);
      return sendSuccess(res, access, 200, 'Effective access breakdown retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async getMyPermissions(req, res, next) {
    try {
      const result = await userRoleService.getMyPermissions(req.organizationId, req.user.id);
      return sendSuccess(res, result, 200, 'Effective permissions retrieved successfully');
    } catch (err) {
      next(err);
    }
  }
}

export const assignmentController = new AssignmentController();
