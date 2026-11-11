import { sequelize } from '../config/database.js';
import { assignmentRepository } from '../repositories/assignment.repository.js';
import { roleRepository } from '../repositories/role.repository.js';
import { authorizationEngine } from './authorization.engine.js';
import { cacheService } from './cache.service.js';
import { auditService } from './audit.service.js';
import { accessControlPublisher, ACCESS_CONTROL_EVENT_TYPES } from '../events/access-control.publisher.js';
import { validateAssignRole } from '../validators/assignment.validator.js';
import { SYSTEM_ROLE_KEYS } from '../constants/system-roles.js';
import { NotFoundError, ConflictError, ForbiddenError, BadRequestError } from '@vyapaar/shared';

export class UserRoleService {
  async assignRole(organizationId, actorUser, payload, correlationId) {
    const validated = validateAssignRole(payload);

    const role = await roleRepository.findById(validated.roleId, { includePermissions: true });
    if (!role) {
      throw new NotFoundError('Role not found');
    }

    // Role must belong to this organization OR be a global system role
    if (role.organization_id !== null && role.organization_id !== organizationId) {
      throw new NotFoundError('Role not found in this organization');
    }

    if (role.status === 'archived') {
      throw new BadRequestError('Cannot assign an archived role');
    }

    // Prevent duplicate active assignment
    const existing = await assignmentRepository.findActiveAssignment(
      organizationId,
      validated.userId,
      validated.roleId
    );
    if (existing) {
      throw new ConflictError('User is already actively assigned this role in this organization');
    }

    // Privilege escalation prevention
    if (role.role_key === SYSTEM_ROLE_KEYS.BUSINESS_OWNER) {
      // Only an existing active business owner can assign the business owner role
      const actorIsOwner = await authorizationEngine.hasPermission(
        actorUser.id,
        organizationId,
        'roles.manage'
      );
      if (!actorIsOwner) {
        throw new ForbiddenError('Only a Business Owner may assign the Business Owner role');
      }
    }

    const assignment = await sequelize.transaction(async (t) => {
      const created = await assignmentRepository.create(
        {
          organization_id: organizationId,
          user_id: validated.userId,
          role_id: validated.roleId,
          assigned_by: actorUser.id,
          status: 'active',
          assigned_at: new Date()
        },
        { transaction: t }
      );

      // Invalidate target user's permission cache
      await cacheService.invalidateUser(organizationId, validated.userId);

      await auditService.recordSecurityEvent({
        eventType: 'USER_ROLE_ASSIGNED',
        organizationId,
        actorUserId: actorUser.id,
        targetUserId: validated.userId,
        targetRoleId: validated.roleId,
        details: { roleKey: role.role_key },
        correlationId
      });

      await accessControlPublisher.publish({
        type: ACCESS_CONTROL_EVENT_TYPES.USER_ROLE_ASSIGNED,
        aggregateType: 'user_role_assignment',
        aggregateId: created.id,
        data: {
          id: created.id,
          organization_id: organizationId,
          user_id: validated.userId,
          role_id: validated.roleId,
          role_key: role.role_key,
          assigned_by: actorUser.id,
          assigned_at: created.assigned_at
        },
        correlationId,
        transaction: t
      });

      return created;
    });

    const fullAssignment = await assignmentRepository.findById(assignment.id, {
      includeRole: true
    });
    return fullAssignment;
  }

  async revokeRoleAssignment(organizationId, actorUser, assignmentId, correlationId) {
    const assignment = await assignmentRepository.findById(assignmentId, { includeRole: true });
    if (!assignment || assignment.organization_id !== organizationId) {
      throw new NotFoundError('Assignment not found in this organization');
    }

    if (assignment.status === 'revoked') {
      return assignment;
    }

    // Critical Invariant Safeguard: Protect final Business Owner authority
    if (assignment.role && assignment.role.role_key === SYSTEM_ROLE_KEYS.BUSINESS_OWNER) {
      const activeOwnersCount = await assignmentRepository.countActiveOwners(organizationId);
      if (activeOwnersCount <= 1) {
        throw new ForbiddenError(
          'Cannot revoke the last remaining active Business Owner role in the organization'
        );
      }
    }

    const updated = await sequelize.transaction(async (t) => {
      const revoked = await assignmentRepository.revoke(assignmentId, { transaction: t });

      // Invalidate target user's permission cache
      await cacheService.invalidateUser(organizationId, assignment.user_id);

      await auditService.recordSecurityEvent({
        eventType: 'USER_ROLE_REVOKED',
        organizationId,
        actorUserId: actorUser.id,
        targetUserId: assignment.user_id,
        targetRoleId: assignment.role_id,
        correlationId
      });

      await accessControlPublisher.publish({
        type: ACCESS_CONTROL_EVENT_TYPES.USER_ROLE_REVOKED,
        aggregateType: 'user_role_assignment',
        aggregateId: assignmentId,
        data: {
          id: assignmentId,
          organization_id: organizationId,
          user_id: assignment.user_id,
          role_id: assignment.role_id,
          revoked_by: actorUser.id,
          revoked_at: revoked.revoked_at
        },
        correlationId,
        transaction: t
      });

      return revoked;
    });

    return updated;
  }

  async listUserRoles(organizationId, targetUserId) {
    const assignments = await assignmentRepository.listUserActiveAssignments(
      organizationId,
      targetUserId
    );
    return assignments;
  }

  async getMyPermissions(organizationId, userId) {
    const perms = await authorizationEngine.getEffectivePermissions(userId, organizationId);
    const assignments = await assignmentRepository.listUserActiveAssignments(organizationId, userId);
    const roles = assignments.map((a) => a.role?.role_key || a.role?.display_name).filter(Boolean);

    return {
      organization_id: organizationId,
      organizationId,
      user_id: userId,
      userId,
      roles,
      permissions: Array.from(perms).sort()
    };
  }
}

export const userRoleService = new UserRoleService();
