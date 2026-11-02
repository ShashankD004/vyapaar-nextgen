import { formatErrorResponse, Logger } from '@vyapaar/shared';

const logger = new Logger({ service: 'api-gateway' });

export function errorHandler(err, req, res, _next) {
  const correlationId = req.correlationId || 'unknown';
  const formatted = formatErrorResponse(err, correlationId);
  const statusCode = formatted.error.statusCode || 500;

  if (statusCode >= 500) {
    logger.error(`Unhandled server error: ${err.message}`, {
      correlationId,
      stack: err.stack,
      url: req.originalUrl,
      method: req.method
    });
  } else {
    logger.warn(`Operational client error [${statusCode}]: ${err.message}`, {
      correlationId,
      errorCode: formatted.error.code,
      url: req.originalUrl,
      method: req.method
    });
  }

  res.status(statusCode).json(formatted);
}

