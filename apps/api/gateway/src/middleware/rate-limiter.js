import crypto from 'node:crypto';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { config } from '../config/index.js';
import { RateLimitError, formatErrorResponse } from '@vyapaar/shared';

/**
 * Extracts a verified user ID from an HS256 Bearer JWT using Node crypto,
 * falling back to normalized IP address so unauthenticated callers cannot spoof
 * rate-limit buckets via arbitrary headers.
 * @param {import('express').Request} req
 * @returns {string}
 */
export function resolveRateLimitKey(req) {
  const auth = req.headers?.authorization;
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    const token = auth.slice(7).trim();
    const parts = token.split('.');
    if (parts.length === 3 && config.jwtAccessSecret) {
      try {
        const [headerB64, payloadB64, sigB64] = parts;
        const expected = crypto
          .createHmac('sha256', config.jwtAccessSecret)
          .update(`${headerB64}.${payloadB64}`)
          .digest('base64url');
        const sigBuf = Buffer.from(sigB64);
        const expBuf = Buffer.from(expected);
        if (sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf)) {
          const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
          if (payload?.sub && (!payload.exp || payload.exp * 1000 > Date.now())) {
            return `user:${payload.sub}`;
          }
        }
      } catch {
        // Invalid token falls back to IP-based bucket
      }
    }
  }
  return `ip:${ipKeyGenerator(req.ip || '127.0.0.1')}`;
}

/**
 * Creates a rate limiter instance with consistent JSON error responses.
 * @param {object} [customOptions={}]
 */
export function createRateLimiter(customOptions = {}) {
  const windowMs = customOptions.windowMs || config.rateLimit.windowMs;
  const max = customOptions.max || config.rateLimit.max;

  return rateLimit({
    windowMs,
    max,
    keyGenerator: resolveRateLimitKey,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res, _next, options) => {
      const error = new RateLimitError(
        `Too many requests. Limit is ${options.max} requests per ${Math.round(windowMs / 1000)} seconds.`,
        { windowMs, max: options.max }
      );
      const responsePayload = formatErrorResponse(error, req.correlationId);
      res.status(options.statusCode).json(responsePayload);
    },
    ...customOptions
  });
}

// General authenticated & read-heavy API rate limiter (default: 600 req/min per user/IP)
export const globalRateLimiter = createRateLimiter({
  skip: (req) => req.path === '/health' || req.path === '/ready'
});

// Mutating / financial write operations rate limiter (default: 180 req/min per user/IP)
export const writeRateLimiter = createRateLimiter({
  max: config.rateLimit.writeMax,
  skip: (req) =>
    !['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) ||
    req.path.startsWith('/api/v1/auth')
});

// Stricter authentication brute-force protection (default: 30 req/min per IP/user)
export const authRateLimiter = createRateLimiter({
  max: config.rateLimit.authMax,
  skip: (req) =>
    !['/api/v1/auth/login', '/api/v1/auth/register', '/api/v1/auth/forgot-password', '/api/v1/auth/reset-password', '/api/v1/auth/google'].includes(
      req.path
    )
});
