import { tokenService } from '../services/token.service.js';
import { UnauthorizedError } from '@vyapaar/shared';

/**
 * Reusable JWT Bearer authentication middleware.
 * Verifies token signature, issuer, audience, and expiration.
 * Attaches a minimal authenticated user identity (`req.user = { id, email }`) to the request.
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
    const decoded = tokenService.verifyAccessToken(token);

    if (!decoded.sub) {
      return next(new UnauthorizedError('Invalid access token claims: missing sub'));
    }

    // Attach minimal identity
    req.user = {
      id: decoded.sub,
      email: decoded.email
    };

    next();
  } catch (err) {
    next(err);
  }
}

