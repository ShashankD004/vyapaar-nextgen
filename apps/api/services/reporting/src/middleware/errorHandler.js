import { formatErrorResponse, ConflictError, ValidationError } from '@vyapaar/shared';
import { config } from '../config/env.js';

export function errorHandler(err, req, res, _next) {
  const correlationId = req.correlationId || req.headers['x-correlation-id'] || 'unknown';
  if (err.name === 'ZodError') {
    const details = err.errors ? err.errors.map((e) => ({ path: e.path.join('.'), message: e.message })) : [];
    err = new ValidationError('Validation failed', details);
  } else if (err.name === 'SequelizeUniqueConstraintError') {
    err = new ConflictError('Record already exists');
  }
  const statusCode = err.statusCode || (err.status && Number.isInteger(err.status) ? err.status : 500);
  const formatted = formatErrorResponse(err, correlationId);
  formatted.error.statusCode = statusCode;
  if (!config.isProd && err.stack) formatted.error.stack = err.stack;
  res.status(statusCode).json(formatted);
}
