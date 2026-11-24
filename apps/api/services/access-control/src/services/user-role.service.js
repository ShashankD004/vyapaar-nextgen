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

  async replaceUserRoles(organizationId, actorUser, targetUserId, payload, correlationId) {
    if (!targetUserId) {
      throw new BadRequestError('targetUserId is required');
    }

    const requestedRoleIds = Array.isArray(payload?.roleIds)
      ? payload.roleIds
      : Array.isArray(payload?.roles)
        ? payload.roles
        : null;

    if (!requestedRoleIds) {
      throw new BadRequestError('roleIds or roles must be an array of role identifiers');
    }

    // Resolve all requested roles
    const targetRoles = [];
    for (const rId of requestedRoleIds) {
      let role = await roleRepository.findById(rId, { includePermissions: true });
      if (!role && typeof rId === 'string') {
        role = await roleRepository.findByKey(organizationId, rId);
      }
      if (!role) {
        throw new NotFoundError(`Role with identifier '${rId}' not found`);
      }
      if (role.organization_id !== null && role.organization_id !== organizationId) {
        throw new NotFoundError(`Role '${role.display_name}' does not belong to this organization`);
      }
      if (role.status === 'archived') {
        throw new BadRequestError(`Cannot assign archived role '${role.display_name}'`);
      }
      targetRoles.push(role);
    }

    // Privilege escalation prevention
    const wantsOwnerRole = targetRoles.some((r) => r.role_key === SYSTEM_ROLE_KEYS.BUSINESS_OWNER);
    if (wantsOwnerRole) {
      const actorIsOwner = await authorizationEngine.hasPermission(
        actorUser.id,
        organizationId,
        'roles.manage'
      );
      if (!actorIsOwner) {
        throw new ForbiddenError('Only an active Business Owner may assign the Business Owner role');
      }
    }

    // Current active assignments
    const currentAssignments = await assignmentRepository.listUserActiveAssignments(
      organizationId,
      targetUserId
    );
    const currentRoleIds = new Set(currentAssignments.map((a) => a.role_id));
    const targetRoleIdSet = new Set(targetRoles.map((r) => r.id));

    // Last-owner invariant safeguard
    const currentlyIsOwner = currentAssignments.some(
      (a) => a.role && a.role.role_key === SYSTEM_ROLE_KEYS.BUSINESS_OWNER
    );
    if (currentlyIsOwner && !wantsOwnerRole) {
      const activeOwnersCount = await assignmentRepository.countActiveOwners(organizationId);
      if (activeOwnersCount <= 1) {
        throw new ForbiddenError(
          'Cannot revoke the last remaining active Business Owner role in the organization'
        );
      }
    }

    // Determine diff
    const toRevoke = currentAssignments.filter((a) => !targetRoleIdSet.has(a.role_id));
    const toAdd = targetRoles.filter((r) => !currentRoleIds.has(r.id));

    await sequelize.transaction(async (t) => {
      // 1. Revoke removed roles
      for (const assignment of toRevoke) {
        await assignmentRepository.revoke(assignment.id, { transaction: t });
      }

      // 2. Assign added roles
      for (const role of toAdd) {
        await assignmentRepository.create(
          {
            organization_id: organizationId,
            user_id: targetUserId,
            role_id: role.id,
            assigned_by: actorUser.id,
            status: 'active',
            assigned_at: new Date()
          },
          { transaction: t }
        );
      }

      // 3. Invalidate target user cache
      await cacheService.invalidateUser(organizationId, targetUserId);

      // 4. Record audit event
      await auditService.recordSecurityEvent({
        eventType: 'USER_ROLES_SYNCHRONIZED',
        organizationId,
        actorUserId: actorUser.id,
        targetUserId,
        details: {
          assignedRoleKeys: targetRoles.map((r) => r.role_key),
          revokedCount: toRevoke.length,
          addedCount: toAdd.length
        },
        correlationId
      });

      // 5. Publish event
      await accessControlPublisher.publish({
        type: ACCESS_CONTROL_EVENT_TYPES.USER_ROLE_ASSIGNED,
        aggregateType: 'user_role_assignment',
        aggregateId: targetUserId,
        data: {
          organization_id: organizationId,
          user_id: targetUserId,
          roles: targetRoles.map((r) => r.role_key),
          assigned_by: actorUser.id,
          timestamp: new Date().toISOString()
        },
        correlationId,
        transaction: t
      });
    });

    return assignmentRepository.listUserActiveAssignments(organizationId, targetUserId);
  }

  async getEffectiveAccess(organizationId, userId) {
    const perms = await authorizationEngine.getEffectivePermissions(userId, organizationId);
    const assignments = await assignmentRepository.listUserActiveAssignments(organizationId, userId);

    return {
      organizationId,
      organization_id: organizationId,
      userId,
      user_id: userId,
      isOwner: assignments.some((a) => a.role?.role_key === SYSTEM_ROLE_KEYS.BUSINESS_OWNER),
      roles: assignments.map((a) => ({
        id: a.role.id,
        roleKey: a.role.role_key,
        displayName: a.role.display_name,
        description: a.role.description,
        isSystem: a.role.is_system,
        assignedAt: a.assigned_at
      })),
      permissions: Array.from(perms).sort(),
      permissionCount: perms.size,
      systemRoles: assignments
        .filter((a) => a.role?.is_system)
        .map((a) => a.role?.role_key)
        .filter(Boolean),
      customRoles: assignments
        .filter((a) => !a.role?.is_system)
        .map((a) => a.role?.role_key)
        .filter(Boolean)
    };
  }

  async listOrganizationMembers(organizationId) {
    const { assignments } = await assignmentRepository.listAssignments(organizationId, {
      status: 'active',
      limit: 250
    });

    const memberMap = new Map();
    for (const a of assignments) {
      if (!memberMap.has(a.user_id)) {
        memberMap.set(a.user_id, {
          userId: a.user_id,
          user_id: a.user_id,
          organizationId,
          roles: [],
          assignedAt: a.assigned_at
        });
      }
      if (a.role) {
        memberMap.get(a.user_id).roles.push({
          assignmentId: a.id,
          roleId: a.role.id,
          roleKey: a.role.role_key,
          displayName: a.role.display_name,
          isSystem: a.role.is_system
        });
      }
    }

    return Array.from(memberMap.values());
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
