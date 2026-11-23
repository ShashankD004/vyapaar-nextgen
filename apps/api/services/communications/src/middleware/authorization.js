import { ForbiddenError } from '@vyapaar/shared';
import { getRedisClient } from '../config/redis.js';
import { config } from '../config/env.js';

export function requirePermission(permission) {
  return async (req, _res, next) => {
    if (!req.user) {
      return next(new ForbiddenError('User context missing'));
    }

    // Direct permissions on token
    if (Array.isArray(req.user.permissions)) {
      if (req.user.permissions.includes(permission) || req.user.permissions.includes('*')) {
        return next();
      }
      return next(new ForbiddenError(`Missing required permission: ${permission}`));
    }

    const redis = getRedisClient();
    const cacheKey = `perms:${req.organizationId}:${req.user.id}`;

    try {
      const cached = await redis.get(cacheKey);
      if (cached) {
        const userPerms = JSON.parse(cached);
        if (userPerms.includes(permission) || userPerms.includes('*')) {
          return next();
        }
        return next(new ForbiddenError(`Missing required permission: ${permission}`));
      }
    } catch (_err) {
      /* ignore */
    }

    // Fallback: check Access Control service
    try {
      const authHeader = req.headers.authorization;
      const res = await fetch(`${config.services.accessControl}/api/v1/access-control/authorize`, {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'X-Organization-Id': req.organizationId,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          mode: 'all',
          permissions: [permission]
        })
      });

      if (res.ok) {
        const body = await res.json();
        if (body.data?.authorized) return next();
      }
    } catch (_err) {
      /* ignore */
    }

    return next(new ForbiddenError(`Missing required permission: ${permission}`));
  };
}

export function requireAnyPermission(permissions) {
  const perms = Array.isArray(permissions) ? permissions : [permissions];
  return async (req, _res, next) => {
    if (!req.user) return next(new ForbiddenError('User context missing'));

    if (Array.isArray(req.user.permissions)) {
      const hasAny = perms.some((p) => req.user.permissions.includes(p) || req.user.permissions.includes('*'));
      if (hasAny) return next();
      return next(new ForbiddenError(`Missing required permission: ${perms.join(' or ')}`));
    }

    const redis = getRedisClient();
    const cacheKey = `perms:${req.organizationId}:${req.user.id}`;

    try {
      const cached = await redis.get(cacheKey);
      if (cached) {
        const userPerms = JSON.parse(cached);
        const hasAny = perms.some((p) => userPerms.includes(p) || userPerms.includes('*'));
        if (hasAny) return next();
        return next(new ForbiddenError(`Missing required permission: ${perms.join(' or ')}`));
      }
    } catch (_err) {
      /* ignore */
    }

    try {
      const authHeader = req.headers.authorization;
      const res = await fetch(`${config.services.accessControl}/api/v1/access-control/authorize`, {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'X-Organization-Id': req.organizationId,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          mode: 'any',
          permissions: perms
        })
      });

      if (res.ok) {
        const body = await res.json();
        if (body.data?.authorized) return next();
      }
    } catch (_err) {
      /* ignore */
    }

    return next(new ForbiddenError(`Missing required permission: ${perms.join(' or ')}`));
  };
}
