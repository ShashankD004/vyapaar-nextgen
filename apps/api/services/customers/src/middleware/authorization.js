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

  // 1. Gateway-propagated effective permissions header (if supplied)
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

  // 2. Token-embedded effective permissions (if supplied on JWT claims)
  if (Array.isArray(req.user.permissions)) {
    return req.user.permissions.includes(permissionKey);
  }

  // 3. Authoritative live evaluation via Module 4 Access Control Microservice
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
      // Fail closed (deny by default) if Access Control service cannot authorize
      return false;
    }
  }

  // Deny by default
  return false;
}

/**
 * Middleware factory enforcing permission checks for Customer operations.
 * Integrates with Module 4 Access Control Microservice and strict deny-by-default rules.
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
