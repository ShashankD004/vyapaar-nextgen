import rateLimit from 'express-rate-limit';
import { config } from '../config/index.js';
import { RateLimitError, formatErrorResponse } from '@vyapaar/shared';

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
    standardHeaders: true, // Return standard RateLimit-* headers
    legacyHeaders: false,  // Disable X-RateLimit-* headers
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

// Global API rate limiter instance
export const globalRateLimiter = createRateLimiter();
