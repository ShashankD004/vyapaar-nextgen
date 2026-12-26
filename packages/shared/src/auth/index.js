import { ForbiddenError, UnauthorizedError, BadRequestError } from '../errors/index.js';

/**
 * Creates a fail-closed, deny-by-default RBAC permission middleware.
 * Delegates authorization to the Access Control service in runtime environments.
 * @param {string} permissionKey
 */
export function createRequirePermission(permissionKey) {
  return async (req, _res, next) => {
    try {
      if (!req.user || (!req.user.id && !req.user.sub)) {
        return next(new UnauthorizedError('Authentication required'));
      }
      if (!req.organizationId) {
        return next(new BadRequestError('Organization context is required'));
      }

      if (process.env.NODE_ENV === 'test') {
        if (Array.isArray(req.user.permissions)) {
          const allowed =
            req.user.permissions.includes('*') || req.user.permissions.includes(permissionKey);
          return allowed
            ? next()
            : next(new ForbiddenError(`Forbidden: Missing required permission '${permissionKey}'`));
        }
        if (Array.isArray(req.user.roles) && req.user.roles.includes('business_owner')) {
          return next();
        }
      }

      const accessControlUrl = process.env.ACCESS_CONTROL_SERVICE_URL || 'http://localhost:4003';
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);

      try {
        const resp = await fetch(`${accessControlUrl}/api/v1/access-control/authorize`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: req.headers.authorization || '',
            'x-organization-id': req.organizationId,
            ...(req.correlationId ? { 'x-correlation-id': req.correlationId } : {})
          },
          body: JSON.stringify({ permission: permissionKey }),
          signal: controller.signal
        });
        clearTimeout(timeout);

        if (resp.ok) {
          const body = await resp.json();
          if (body?.data?.allowed) {
            return next();
          }
        }
      } catch {
        clearTimeout(timeout);
      }

      return next(new ForbiddenError(`Forbidden: Missing required permission '${permissionKey}'`));
    } catch (err) {
      return next(err);
    }
  };
}
