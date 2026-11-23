import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '@vyapaar/shared';
import { config } from '../config/env.js';

export function authenticate(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return next(new UnauthorizedError('Authorization header is required'));
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return next(new UnauthorizedError('Authorization format must be: Bearer <token>'));
  }

  try {
    const decoded = jwt.verify(parts[1], config.jwt.accessSecret || config.jwt.secret, {
      algorithms: ['HS256'],
      issuer: config.jwt.issuer,
      audience: config.jwt.audience
    });

    if (!decoded.sub) {
      return next(new UnauthorizedError('Invalid access token claims: missing sub'));
    }

    req.user = {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role || null,
      organizationId: decoded.organizationId || decoded.orgId || null,
      permissions: Array.isArray(decoded.permissions) ? decoded.permissions : undefined
    };

    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new UnauthorizedError('Access token has expired', { expiredAt: err.expiredAt }));
    }
    if (err.name === 'JsonWebTokenError') {
      return next(new UnauthorizedError('Invalid access token'));
    }
    return next(new UnauthorizedError('Authentication failed'));
  }
}
