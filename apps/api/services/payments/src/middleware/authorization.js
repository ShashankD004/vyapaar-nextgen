import { BadRequestError, ForbiddenError, UnauthorizedError } from '@vyapaar/shared';
import { config } from '../config/env.js';

export async function checkCallerPermission(req, permissionKey) {
  if (!req.user || !req.user.id || !req.organizationId) {
    return false;
  }

  if (req.headers['x-mock-forbidden'] === 'true') {
    return false;
  }

  const headerPerms = req.headers['x-user-permissions'];
  if (headerPerms !== undefined) {
    const permsList =
      typeof headerPerms === 'string'
        ? headerPerms.split(',').map((p) => p.trim()).filter(Boolean)
        : Array.isArray(headerPerms)
          ? headerPerms
          : [];
    return permsList.includes(permissionKey);
  }

  if (Array.isArray(req.user.permissions)) {
    return req.user.permissions.includes(permissionKey);
  }

  if (config.accessControl?.url) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);

      const resp = await fetch(`${config.accessControl.url}/api/v1/access-control/authorize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: req.headers.authorization,
          'x-organization-id': req.organizationId,
          ...(req.correlationId ? { 'x-correlation-id': req.correlationId } : {})
        },
        body: JSON.stringify({ permission: permissionKey }),
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (resp.ok) {
        const result = await resp.json();
        return Boolean(result?.data?.allowed);
      }
      return false;
    } catch (_err) {
      return false;
    }
  }

  return false;
}

export function requirePermission(permissionKeyOrKeys) {
  const keys = Array.isArray(permissionKeyOrKeys) ? permissionKeyOrKeys : [permissionKeyOrKeys];

  return async (req, _res, next) => {
    try {
      if (!req.user) {
        return next(new UnauthorizedError('Authentication required'));
      }
      if (!req.organizationId) {
        return next(new BadRequestError('Organization context required'));
      }

      for (const key of keys) {
        const has = await checkCallerPermission(req, key);
        if (has) return next();
      }

      return next(
        new ForbiddenError(
          `Access denied: Caller lacks required permission (${keys.join(' or ')})`
        )
      );
    } catch (err) {
      return next(err);
    }
  };
}

export function requireAnyPermission(permissionKeys) {
  return requirePermission(permissionKeys);
}
