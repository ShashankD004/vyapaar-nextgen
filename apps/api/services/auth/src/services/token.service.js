import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { config } from '../config/env.js';
import { generateSecureToken, hashToken } from '../utils/tokenHash.js';
import { UnauthorizedError } from '@vyapaar/shared';

export class TokenService {
  /**
   * Issues a short-lived signed JWT access token.
   * @param {object} user - User record or sanitized object
   * @returns {string} Signed JWT
   */
  generateAccessToken(user) {
    if (!user || !user.id) {
      throw new Error('Valid user object with id is required for access token issuance');
    }

    const payload = {
      sub: user.id,
      email: user.email,
      jti: randomUUID(),
      ...(Array.isArray(user.platformRoles) && user.platformRoles.length > 0
        ? { platformRoles: user.platformRoles }
        : {})
    };

    return jwt.sign(payload, config.jwt.secret, {
      algorithm: 'HS256',
      issuer: config.jwt.issuer,
      audience: config.jwt.audience,
      expiresIn: config.jwt.accessTokenTtlSec
    });
  }

  /**
   * Verifies and decodes a JWT access token.
   * Validates signature, issuer, audience, and expiration.
   * @param {string} token
   * @returns {object} Decoded JWT payload
   */
  verifyAccessToken(token) {
    try {
      return jwt.verify(token, config.jwt.secret, {
        algorithms: ['HS256'],
        issuer: config.jwt.issuer,
        audience: config.jwt.audience
      });
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        throw new UnauthorizedError('Access token has expired', { expiredAt: err.expiredAt });
      }
      if (err.name === 'JsonWebTokenError') {
        throw new UnauthorizedError(`Invalid access token: ${err.message}`);
      }
      throw new UnauthorizedError('Authentication failed');
    }
  }

  /**
   * Generates a cryptographically random opaque refresh token and its hash.
   * @returns {{ token: string, tokenHash: string, expiresAt: Date }}
   */
  generateRefreshToken() {
    const token = generateSecureToken(32);
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + config.jwt.refreshTokenTtlSec * 1000);
    return { token, tokenHash, expiresAt };
  }

  /**
   * Generates a secure email verification token and its hash.
   * @returns {{ token: string, tokenHash: string, expiresAt: Date }}
   */
  generateEmailVerificationToken() {
    const token = generateSecureToken(32);
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + config.tokens.emailVerificationTtlSec * 1000);
    return { token, tokenHash, expiresAt };
  }

  /**
   * Generates a secure password reset token and its hash.
   * @returns {{ token: string, tokenHash: string, expiresAt: Date }}
   */
  generatePasswordResetToken() {
    const token = generateSecureToken(32);
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + config.tokens.passwordResetTtlSec * 1000);
    return { token, tokenHash, expiresAt };
  }
}

export const tokenService = new TokenService();

