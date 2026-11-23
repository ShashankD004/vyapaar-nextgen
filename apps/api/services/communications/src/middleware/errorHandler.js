import { formatErrorResponse, logger } from '@vyapaar/shared';

export function errorHandler(err, req, res, _next) {
  const correlationId = req.correlationId || req.headers['x-correlation-id'] || 'system';

  if (!err.statusCode || err.statusCode >= 500) {
    logger.error(`[Communications API Error] ${req.method} ${req.originalUrl}:`, err);
  }

  const statusCode = err.statusCode || 500;
  const formatted = formatErrorResponse(err, correlationId);

  return res.status(statusCode).json(formatted);
}
