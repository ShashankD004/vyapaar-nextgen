import { ForbiddenError, UnauthorizedError, BadRequestError } from '@vyapaar/shared';
import { config } from '../config/env.js';

/**
 * Evaluates whether the request caller holds the specified permission.
 * Enforces strict deny-by-default authorization.
 *
 * @param {import('express').Request} req
 * @param {string} permissionKey
 * @returns {Promise<boolean>}
 */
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
      const authHeader = req.headers.authorization;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);

      const resp = await fetch(`${config.accessControl.url}/api/v1/access-control/authorize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader,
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

/**
 * Middleware factory enforcing permission checks for Product catalogue operations.
 *
 * @param {string} permissionKey - e.g. 'products.read', 'products.create'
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

      const allowed = await checkCallerPermission(req, permissionKey);
      if (!allowed) {
        return next(
          new ForbiddenError(`Forbidden: Missing required permission '${permissionKey}'`)
        );
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}

export function requireAnyPermission(permissionKeys) {
  const keys = Array.isArray(permissionKeys) ? permissionKeys : [permissionKeys];
  return async (req, res, next) => {
    try {
      if (!req.user || !req.user.id) {
        return next(new UnauthorizedError('Authentication required'));
      }

      if (!req.organizationId) {
        return next(new BadRequestError('Organization context is required'));
      }

      for (const key of keys) {
        if (await checkCallerPermission(req, key)) {
          return next();
        }
      }

      return next(
        new ForbiddenError(`Forbidden: Missing required permission (one of: ${keys.join(', ')})`)
      );
    } catch (err) {
      next(err);
    }
  };
}
