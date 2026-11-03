import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';
import { RateLimitError, formatErrorResponse } from '@vyapaar/shared';

/**
 * Factory for creating Auth Service rate limiters.
 * @param {object} [customOptions={}]
 */
export function createAuthRateLimiter(customOptions = {}) {
  const { forceInTest = false, ...rateLimitOptions } = customOptions;
  const windowMs = rateLimitOptions.windowMs || config.rateLimit.windowMs;
  const max = rateLimitOptions.max || config.rateLimit.max;

  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => config.isTest && !forceInTest,
    handler: (req, res, _next, options) => {
      const error = new RateLimitError(
        `Too many authentication attempts. Please try again after ${Math.round(windowMs / 1000)} seconds.`,
        { windowMs, max: options.max }
      );
      res.status(options.statusCode).json(formatErrorResponse(error, req.correlationId));
    },
    ...rateLimitOptions
  });
}

// Global Auth Service rate limiter
export const authRateLimiter = createAuthRateLimiter();

// Stricter rate limiter for sensitive authentication endpoints (e.g., login, forgot-password)
export const strictAuthRateLimiter = createAuthRateLimiter({
  windowMs: 60000,
  max: 10
});
