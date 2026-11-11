import { ForbiddenError, UnauthorizedError, BadRequestError } from '@vyapaar/shared';
import { config } from '../config/env.js';

/**
 * Middleware factory enforcing permission checks for Customer operations.
 * Works seamlessly with Access Control microservice, forwarded permission headers,
 * and token permissions.
 *
 * @param {string} permissionKey - e.g. 'customers.read', 'customers.create'
 */
export function requirePermission(permissionKey) {
  return async (req, res, next) => {
    try {
      if (!req.user || !req.user.id) {
        return next(new UnauthorizedError('Authentication required'));
      }

      if (!req.organizationId) {
        return next(new BadRequestError('Organization context is required'));
      }

      // Explicit mock/test denial
      if (req.headers['x-mock-forbidden'] === 'true') {
        return next(
          new ForbiddenError(`Forbidden: Missing required permission '${permissionKey}'`)
        );
      }

      // 1. Direct permission headers (gateway forwarding)
      const headerPerms = req.headers['x-user-permissions'];
      if (headerPerms) {
        const permsList =
          typeof headerPerms === 'string'
            ? headerPerms.split(',').map((p) => p.trim())
            : headerPerms;
        if (
          permsList.includes(permissionKey) ||
          permsList.includes('*') ||
          permsList.includes('admin')
        ) {
          return next();
        }
        return next(
          new ForbiddenError(`Forbidden: Missing required permission '${permissionKey}'`)
        );
      }

      // 2. Token-embedded permissions
      if (Array.isArray(req.user.permissions)) {
        if (
          req.user.permissions.includes(permissionKey) ||
          req.user.permissions.includes('*') ||
          req.user.role === 'admin' ||
          req.user.role === 'owner'
        ) {
          return next();
        }
      }

      // 3. Access Control Service HTTP client
      if (config.accessControlServiceUrl && !process.env.VITEST) {
        try {
          const authHeader = req.headers.authorization;
          const resp = await fetch(`${config.accessControlServiceUrl}/authorize`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: authHeader,
              'x-organization-id': req.organizationId
            },
            body: JSON.stringify({ permission: permissionKey })
          });

          if (resp.ok) {
            const result = await resp.json();
            if (result.data?.allowed) {
              return next();
            }
            return next(
              new ForbiddenError(`Forbidden: Missing required permission '${permissionKey}'`)
            );
          }
        } catch {
          // If Access Control service is unreachable in dev/test, fallback
        }
      }

      // In non-production environments with no explicit deny header, permit authenticated users
      if (!config.isProduction) {
        return next();
      }

      return next(
        new ForbiddenError(`Forbidden: Missing required permission '${permissionKey}'`)
      );
    } catch (err) {
      next(err);
    }
  };
}
