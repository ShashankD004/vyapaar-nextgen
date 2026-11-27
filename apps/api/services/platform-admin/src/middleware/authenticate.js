import jwt from 'jsonwebtoken';
import { AppError } from '@vyapaar/shared';
import { env } from '../config/env.js';
import { VALID_PLATFORM_ROLES } from '../constants/platform-rbac.js';

export function authenticate(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication token required', 401, 'UNAUTHORIZED'));
  }

  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, env.jwtAccessSecret, {
      issuer: env.jwtIssuer,
      audience: env.jwtAudience
    });

    const platformRoles = (decoded.platformRoles || []).filter((r) => VALID_PLATFORM_ROLES.has(r));
    const tenantRoles = decoded.roles || [];

    // Strict boundary: ordinary tenant business_owner/admin roles NEVER imply platform roles
    req.user = {
      id: decoded.sub || decoded.userId || decoded.id,
      email: decoded.email,
      platformRoles,
      tenantRoles,
      permissions: decoded.permissions || []
    };
    req.authHeader = authHeader;
    return next();
  } catch {
    return next(new AppError('Invalid or expired authentication token', 401, 'INVALID_TOKEN'));
  }
}
