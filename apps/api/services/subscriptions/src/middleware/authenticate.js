import jwt from 'jsonwebtoken';
import { AppError } from '@vyapaar/shared';
import { env } from '../config/env.js';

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
    req.user = {
      id: decoded.sub || decoded.userId || decoded.id,
      email: decoded.email,
      roles: Array.isArray(decoded.roles) ? decoded.roles : undefined,
      permissions: Array.isArray(decoded.permissions) ? decoded.permissions : undefined
    };
    req.authHeader = authHeader;
    return next();
  } catch {
    return next(new AppError('Invalid or expired authentication token', 401, 'INVALID_TOKEN'));
  }
}
