import { sequelize } from '../config/database.js';
import { roleRepository } from '../repositories/role.repository.js';
import { permissionRepository } from '../repositories/permission.repository.js';
import { cacheService } from './cache.service.js';
import { auditService } from './audit.service.js';
import { accessControlPublisher, ACCESS_CONTROL_EVENT_TYPES } from '../events/access-control.publisher.js';
import {
  validateCreateRole,
  validateUpdateRole,
  validateReplacePermissions
} from '../validators/role.validator.js';
import { NotFoundError, ConflictError, ForbiddenError, BadRequestError } from '@vyapaar/shared';

export class RoleService {
  async listRoles(organizationId, { status = 'active', isSystem, page = 1, limit = 50 } = {}) {
    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const offset = (parsedPage - 1) * parsedLimit;

    const { total, roles } = await roleRepository.listAvailableForOrg(
      organizationId,
      {
        status,
        isSystem: typeof isSystem === 'string' ? isSystem === 'true' : isSystem,
        limit: parsedLimit,
        offset
      }
    );

    return {
      roles,
      pagination: {
        page: parsedPage,
        limit: parsedLimit,
        total,
        totalPages: Math.ceil(total / parsedLimit)
      }
    };
  }

  async getRole(organizationId, roleId) {
    const role = await roleRepository.findById(roleId, { includePermissions: true });
    if (!role) {
      throw new NotFoundError('Role not found');
    }

    // Role must belong to the organization OR be a global system role
    if (role.organization_id !== null && role.organization_id !== organizationId) {
      throw new NotFoundError('Role not found in this organization');
    }

    const assignmentCount = await roleRepository.countRoleAssignments(roleId, organizationId);
    const roleData = role.toJSON();
    roleData.assignment_count = assignmentCount;

    return roleData;
  }

  async createCustomRole(organizationId, actorUser, payload, correlationId) {
    const validated = validateCreateRole(payload);

    // Enforce uniqueness of role name within organization
    const existing = await roleRepository.findCustomRoleByName(
      organizationId,
      validated.displayName
    );
    if (existing) {
      throw new ConflictError(
        `A role with the name '${validated.displayName}' already exists in this organization`
      );
    }

    // Generate safe role_key slug
    const roleKey = `custom_${validated.displayName
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')}`;

    // Verify all permission keys exist in database
    const permissions = await permissionRepository.findByKeys(validated.permissions);
    if (permissions.length !== validated.permissions.length) {
      const foundKeys = new Set(permissions.map((p) => p.permission_key));
      const missing = validated.permissions.filter((k) => !foundKeys.has(k));
      throw new BadRequestError(`Invalid permissions: ${missing.join(', ')}`);
    }

    const permissionIds = permissions.map((p) => p.id);

    // Managed transaction for Role + RolePermissions + Audit + Event
    const result = await sequelize.transaction(async (t) => {
      const role = await roleRepository.create(
        {
          organization_id: organizationId,
          role_key: roleKey,
          display_name: validated.displayName,
          description: validated.description || null,
          is_system: false,
          is_default: false,
          is_protected: false,
          status: 'active',
          created_by: actorUser.id
        },
        { transaction: t }
      );

      const roleWithPerms = await roleRepository.setRolePermissions(
        role.id,
        permissionIds,
        { transaction: t }
      );

      await auditService.recordSecurityEvent({
        eventType: 'ROLE_CREATED',
        organizationId,
        actorUserId: actorUser.id,
        targetRoleId: role.id,
        details: { displayName: validated.displayName, permissions: validated.permissions },
        correlationId
      });

      await accessControlPublisher.publish({
        type: ACCESS_CONTROL_EVENT_TYPES.ROLE_CREATED,
        aggregateType: 'role',
        aggregateId: role.id,
        data: {
          id: role.id,
          organization_id: organizationId,
          role_key: roleKey,
          display_name: validated.displayName,
          created_by: actorUser.id,
          permissions: validated.permissions,
          created_at: role.created_at
        },
        correlationId,
        transaction: t
      });

      return roleWithPerms;
    });

    return result;
  }

  async updateCustomRole(organizationId, roleId, actorUser, payload, correlationId) {
    const validated = validateUpdateRole(payload);

    const role = await roleRepository.findById(roleId);
    if (!role || (role.organization_id !== null && role.organization_id !== organizationId)) {
      throw new NotFoundError('Role not found in this organization');
    }

    if (role.is_system || role.is_protected) {
      throw new ForbiddenError('System and protected roles cannot be modified');
    }

    if (role.status === 'archived') {
      throw new BadRequestError('Cannot modify an archived role');
    }

    if (validated.displayName && validated.displayName !== role.display_name) {
      const existing = await roleRepository.findCustomRoleByName(
        organizationId,
        validated.displayName,
        roleId
      );
      if (existing) {
        throw new ConflictError(
          `A role with the name '${validated.displayName}' already exists in this organization`
        );
      }
    }

    const updateData = {};
    if (validated.displayName) updateData.display_name = validated.displayName;
    if (validated.description !== undefined) updateData.description = validated.description;

    const updated = await roleRepository.update(roleId, updateData);

    await auditService.recordSecurityEvent({
      eventType: 'ROLE_UPDATED',
      organizationId,
      actorUserId: actorUser.id,
      targetRoleId: roleId,
      details: updateData,
      correlationId
    });

    await accessControlPublisher.publish({
      type: ACCESS_CONTROL_EVENT_TYPES.ROLE_UPDATED,
      aggregateType: 'role',
      aggregateId: roleId,
      data: {
        id: roleId,
        organization_id: organizationId,
        display_name: updated.display_name,
        description: updated.description,
        updated_at: updated.updated_at
      },
      correlationId
    });

    return updated;
  }

  async replaceRolePermissions(organizationId, roleId, actorUser, payload, correlationId) {
    const validated = validateReplacePermissions(payload);

    const role = await roleRepository.findById(roleId);
    if (!role || (role.organization_id !== null && role.organization_id !== organizationId)) {
      throw new NotFoundError('Role not found in this organization');
    }

    if (role.is_system || role.is_protected) {
      throw new ForbiddenError('Permissions of system roles cannot be modified');
    }

    if (role.status === 'archived') {
      throw new BadRequestError('Cannot modify permissions of an archived role');
    }

    const permissions = await permissionRepository.findByKeys(validated.permissions);
    if (permissions.length !== validated.permissions.length) {
      const foundKeys = new Set(permissions.map((p) => p.permission_key));
      const missing = validated.permissions.filter((k) => !foundKeys.has(k));
      throw new BadRequestError(`Invalid permissions: ${missing.join(', ')}`);
    }

    const permissionIds = permissions.map((p) => p.id);

    const updatedRole = await sequelize.transaction(async (t) => {
      const roleWithPerms = await roleRepository.setRolePermissions(
        roleId,
        permissionIds,
        { transaction: t }
      );

      // Invalidate organization permissions cache
      await cacheService.invalidateOrganization(organizationId);

      await auditService.recordSecurityEvent({
        eventType: 'ROLE_PERMISSIONS_UPDATED',
        organizationId,
        actorUserId: actorUser.id,
        targetRoleId: roleId,
        details: { permissions: validated.permissions },
        correlationId
      });

      await accessControlPublisher.publish({
        type: ACCESS_CONTROL_EVENT_TYPES.ROLE_PERMISSIONS_UPDATED,
        aggregateType: 'role',
        aggregateId: roleId,
        data: {
          id: roleId,
          organization_id: organizationId,
          permissions: validated.permissions,
          updated_at: new Date().toISOString()
        },
        correlationId,
        transaction: t
      });

      return roleWithPerms;
    });

    return updatedRole;
  }

  async archiveCustomRole(organizationId, roleId, actorUser, correlationId) {
    const role = await roleRepository.findById(roleId);
    if (!role || (role.organization_id !== null && role.organization_id !== organizationId)) {
      throw new NotFoundError('Role not found in this organization');
    }

    if (role.is_system || role.is_protected) {
      throw new ForbiddenError('System and protected roles cannot be archived');
    }

    if (role.status === 'archived') {
      throw new BadRequestError('Role is already archived');
    }

    const isAssigned = await roleRepository.isRoleActivelyAssigned(roleId, organizationId);
    if (isAssigned) {
      throw new ConflictError(
        'Cannot archive role that is currently assigned to active members. Reassign or revoke memberships before archiving.'
      );
    }

    const archived = await roleRepository.archive(roleId);

    // Invalidate cache
    await cacheService.invalidateOrganization(organizationId);

    await auditService.recordSecurityEvent({
      eventType: 'ROLE_ARCHIVED',
      organizationId,
      actorUserId: actorUser.id,
      targetRoleId: roleId,
      correlationId
    });

    await accessControlPublisher.publish({
      type: ACCESS_CONTROL_EVENT_TYPES.ROLE_ARCHIVED,
      aggregateType: 'role',
      aggregateId: roleId,
      data: {
        id: roleId,
        organization_id: organizationId,
        status: 'archived',
        archived_at: new Date().toISOString()
      },
      correlationId
    });

    return archived;
  }
}

export const roleService = new RoleService();
