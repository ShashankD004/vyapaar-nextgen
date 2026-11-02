import { formatErrorResponse } from '@vyapaar/shared';
import { logger } from './request-logger.js';
import { config } from '../config/index.js';

/**
 * Centralized error handling middleware.
 * Ensures consistent JSON response structure and prevents stack trace leakage in production.
 */
export function errorHandler(err, req, res, _next) {
  const correlationId = req.correlationId || 'unknown';
  const statusCode = err.statusCode || (err.status && Number.isInteger(err.status) ? err.status : 500);

  // Format standard response
  const formatted = formatErrorResponse(err, correlationId);
  formatted.error.statusCode = statusCode;

  // Mask stack trace in production environments
  if (!config.isProduction && err.stack) {
    formatted.error.stack = err.stack;
  }

  // Structured logging based on severity
  if (statusCode >= 500) {
    logger.error({
      err,
      correlationId,
      url: req.originalUrl,
      method: req.method,
      statusCode
    }, `Internal Server Error: ${err.message}`);
  } else {
    logger.warn({
      correlationId,
      url: req.originalUrl,
      method: req.method,
      statusCode,
      code: formatted.error.code
    }, `Client Operational Error [${statusCode}]: ${err.message}`);
  }

  res.status(statusCode).json(formatted);
}
