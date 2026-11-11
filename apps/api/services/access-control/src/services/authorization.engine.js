import { assignmentRepository } from '../repositories/assignment.repository.js';
import { cacheService } from './cache.service.js';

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
   */
  async hasPermission(userId, organizationId, permissionKey) {
    if (!permissionKey) return false;
    const permissions = await this.getEffectivePermissions(userId, organizationId);
    return permissions.has(permissionKey);
  }

  /**
   * Verifies if a user holds at least one of the specified permissions.
   */
  async hasAnyPermission(userId, organizationId, permissionKeys = []) {
    if (!permissionKeys || permissionKeys.length === 0) return false;
    const permissions = await this.getEffectivePermissions(userId, organizationId);
    return permissionKeys.some((k) => permissions.has(k));
  }

  /**
   * Verifies if a user holds all of the specified permissions.
   */
  async hasAllPermissions(userId, organizationId, permissionKeys = []) {
    if (!permissionKeys || permissionKeys.length === 0) return false;
    const permissions = await this.getEffectivePermissions(userId, organizationId);
    return permissionKeys.every((k) => permissions.has(k));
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
