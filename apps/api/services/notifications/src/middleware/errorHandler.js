import { formatErrorResponse, logger } from '@vyapaar/shared';

export function errorHandler(err, req, res, _next) {
  const correlationId = req.correlationId || req.headers['x-correlation-id'] || 'trace-unknown';
  const statusCode = err.statusCode || 500;

  if (statusCode >= 500) {
    logger.error(`[Error] 500 Internal: ${err.message}`, { stack: err.stack, correlationId });
  } else {
    logger.warn(`[Client Error] ${statusCode}: ${err.message}`, { correlationId });
  }

  const formatted = formatErrorResponse(err, correlationId);
  res.status(statusCode).json(formatted);
}
