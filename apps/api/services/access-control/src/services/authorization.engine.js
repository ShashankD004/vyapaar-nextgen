import { assignmentRepository } from '../repositories/assignment.repository.js';
import { cacheService } from './cache.service.js';
import { normalizePermissionKey } from '../constants/permissions.js';
import { sequelize } from '../models/index.js';

export class AuthorizationEngine {
  /**
   * Resolves effective permissions for a user within an organization context.
   * Leverages Redis cache if available, falling back safely to relational DB.
   *
   * @param {string} userId - Authenticated user UUID
   * @param {string} organizationId - Target organization UUID
   * @returns {Promise<Set<string>>} Set of granted permission keys
   */
  async getEffectivePermissions(userId, organizationId) {
    if (!userId || !organizationId) {
      return new Set();
    }

    // Enforce active organization membership in runtime environments
    if (process.env.NODE_ENV !== 'test') {
      const [memberRows] = await sequelize.query(
        `SELECT id FROM organization_members
         WHERE organization_id = :organizationId AND user_id = :userId AND membership_status = 'active'
         LIMIT 1`,
        { replacements: { organizationId, userId } }
      );
      if (!memberRows || memberRows.length === 0) {
        return new Set();
      }
    }

    // 1. Try cache lookup
    const cached = await cacheService.getPermissions(organizationId, userId);
    if (cached && Array.isArray(cached)) {
      return new Set(cached);
    }

    // 2. Query authoritative active role assignments
    const assignments = await assignmentRepository.listUserActiveAssignments(
      organizationId,
      userId
    );

    const permissionSet = new Set();

    for (const assignment of assignments) {
      if (assignment.status === 'active' && assignment.role && assignment.role.status === 'active') {
        const permissions = assignment.role.permissions || [];
        for (const p of permissions) {
          if (p.permission_key) {
            permissionSet.add(p.permission_key);
          }
        }
      }
    }

    // 3. Populate cache
    await cacheService.setPermissions(
      organizationId,
      userId,
      Array.from(permissionSet)
    );

    return permissionSet;
  }

  /**
   * Verifies if a user holds a specific permission in an organization.
   * Supports both dot and colon notation (e.g. 'invoices.issue' and 'invoices:issue').
   */
  async hasPermission(userId, organizationId, permissionKey) {
    if (!permissionKey) return false;
    const permissions = await this.getEffectivePermissions(userId, organizationId);
    const normalized = normalizePermissionKey(permissionKey);
    return permissions.has(permissionKey) || permissions.has(normalized);
  }

  /**
   * Verifies if a user holds at least one of the specified permissions.
   */
  async hasAnyPermission(userId, organizationId, permissionKeys = []) {
    if (!permissionKeys || permissionKeys.length === 0) return false;
    const permissions = await this.getEffectivePermissions(userId, organizationId);
    return permissionKeys.some((k) => permissions.has(k) || permissions.has(normalizePermissionKey(k)));
  }

  /**
   * Verifies if a user holds all of the specified permissions.
   */
  async hasAllPermissions(userId, organizationId, permissionKeys = []) {
    if (!permissionKeys || permissionKeys.length === 0) return false;
    const permissions = await this.getEffectivePermissions(userId, organizationId);
    return permissionKeys.every((k) => permissions.has(k) || permissions.has(normalizePermissionKey(k)));
  }

  /**
   * Evaluates resource-level authorization.
   * Verifies that:
   * 1. The resource is present and belongs to the active tenant organization (resource.organization_id === organizationId).
   * 2. If allowedStatuses is configured, the resource's status is compliant.
   * 3. If requiredPermission is configured, the user holds that permission in the organization.
   */
  async hasResourceAccess(userId, organizationId, resource, { permission, allowedStatuses, ownerField = 'organization_id' } = {}) {
    if (!resource || !organizationId || !userId) return false;
    // Strict multi-tenant isolation guard
    if (resource[ownerField] !== undefined && resource[ownerField] !== organizationId) {
      return false;
    }
    // Record status guard (e.g. draft, active)
    if (Array.isArray(allowedStatuses) && allowedStatuses.length > 0) {
      if (!allowedStatuses.includes(resource.status)) {
        return false;
      }
    }
    // Permission guard
    if (permission) {
      const allowed = await this.hasPermission(userId, organizationId, permission);
      if (!allowed) return false;
    }
    return true;
  }

  /**
   * Contextual resource access evaluation.
   * Evaluates base permissions and resource-level constraints (e.g. assigned_to, creator).
   */
  async authorizeResourceAccess({
    userId,
    organizationId,
    requiredPermission,
    resourceOwnerId = null,
    allowOwnerBypass = true
  }) {
    const hasBase = await this.hasPermission(userId, organizationId, requiredPermission);
    if (hasBase) return true;

    // Optional ownership-based fallback
    if (allowOwnerBypass && resourceOwnerId && resourceOwnerId === userId) {
      return true;
    }

    return false;
  }
}

export const authorizationEngine = new AuthorizationEngine();
