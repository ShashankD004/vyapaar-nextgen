import { authorizationEngine } from '../services/authorization.engine.js';
import { ForbiddenError, UnauthorizedError, BadRequestError } from '@vyapaar/shared';

/**
 * Middleware factory enforcing that the authenticated user holds a specific permission
 * within the validated organization context.
 *
 * @param {string} permissionKey - e.g. 'roles.create', 'invoices.issue'
 */
export function requirePermission(permissionKey) {
  return async (req, res, next) => {
    try {
      if (!req.user || !req.user.id) {
        return next(new UnauthorizedError('Authentication required'));
      }

      if (!req.organizationId) {
        return next(new BadRequestError('Organization context is required for authorization'));
      }

      const hasPerm = await authorizationEngine.hasPermission(
        req.user.id,
        req.organizationId,
        permissionKey
      );

      if (!hasPerm) {
        return next(
          new ForbiddenError(`Forbidden: Missing required permission '${permissionKey}'`)
        );
      }

      req.authorization = {
        granted: true,
        permission: permissionKey
      };

      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Middleware factory requiring at least ONE of the provided permissions.
 */
export function requireAnyPermission(permissionKeys = []) {
  return async (req, res, next) => {
    try {
      if (!req.user || !req.user.id) {
        return next(new UnauthorizedError('Authentication required'));
      }

      if (!req.organizationId) {
        return next(new BadRequestError('Organization context is required for authorization'));
      }

      const hasAny = await authorizationEngine.hasAnyPermission(
        req.user.id,
        req.organizationId,
        permissionKeys
      );

      if (!hasAny) {
        return next(
          new ForbiddenError(
            `Forbidden: Requires at least one of [${permissionKeys.join(', ')}]`
          )
        );
      }

      req.authorization = {
        granted: true,
        permissions: permissionKeys
      };

      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Middleware factory requiring ALL of the provided permissions.
 */
export function requireAllPermissions(permissionKeys = []) {
  return async (req, res, next) => {
    try {
      if (!req.user || !req.user.id) {
        return next(new UnauthorizedError('Authentication required'));
      }

      if (!req.organizationId) {
        return next(new BadRequestError('Organization context is required for authorization'));
      }

      const hasAll = await authorizationEngine.hasAllPermissions(
        req.user.id,
        req.organizationId,
        permissionKeys
      );

      if (!hasAll) {
        return next(
          new ForbiddenError(
            `Forbidden: Requires all of permissions [${permissionKeys.join(', ')}]`
          )
        );
      }

      req.authorization = {
        granted: true,
        permissions: permissionKeys
      };

      next();
    } catch (err) {
      next(err);
    }
  };
}
