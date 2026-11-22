import { logger } from '@vyapaar/shared';

export function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || err.status || 500;
  const isServer = statusCode >= 500;

  if (isServer) {
    logger.error(
      {
        err: {
          message: err.message,
          stack: err.stack,
          name: err.name
        },
        correlationId: req.correlationId,
        path: req.originalUrl,
        method: req.method
      },
      'Unhandled error in Payments service'
    );
  }

  const responseBody = {
    success: false,
    error: {
      code: err.code || (isServer ? 'INTERNAL_SERVER_ERROR' : 'BAD_REQUEST'),
      message: err.message || 'An unexpected error occurred',
      statusCode,
      correlationId: req.correlationId,
      ...(err.details ? { details: err.details } : {})
    }
  };

  res.status(statusCode).json(responseBody);
}
