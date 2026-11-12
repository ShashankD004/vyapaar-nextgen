import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { UnauthorizedError } from '@vyapaar/shared';

/**
 * Reusable JWT Bearer authentication middleware for Customers Service.
 * Validates access tokens issued by Auth Service.
 */
export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return next(new UnauthorizedError('Authorization header is required'));
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return next(new UnauthorizedError('Authorization format must be: Bearer <token>'));
  }

  const token = parts[1];

  try {
    const decoded = jwt.verify(token, config.jwt.secret, {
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

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new UnauthorizedError('Access token has expired', { expiredAt: err.expiredAt }));
    }
    if (err.name === 'JsonWebTokenError') {
      return next(new UnauthorizedError(`Invalid access token: ${err.message}`));
    }
    return next(new UnauthorizedError('Authentication failed'));
  }
}
