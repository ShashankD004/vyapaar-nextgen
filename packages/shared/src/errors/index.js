/**
 * Vyapaar NextGEN - Standard Error Classes and Utilities
 * Provides uniform structured operational errors across all services.
 */

export class AppError extends Error {
  /**
   * @param {string} message - Human-readable error message
   * @param {number} [statusCode=500] - HTTP status code
   * @param {string} [errorCode='INTERNAL_SERVER_ERROR'] - Machine-readable error code
   * @param {any} [details=null] - Additional contextual details / validation issues
   * @param {boolean} [isOperational=true] - Whether this is an expected operational error
   */
  constructor(
    message,
    statusCode = 500,
    errorCode = 'INTERNAL_SERVER_ERROR',
    details = null,
    isOperational = true
  ) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
    this.isOperational = isOperational;
    this.timestamp = new Date().toISOString();
    Error.captureStackTrace(this, this.constructor);
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'Bad Request', details = null) {
    super(message, 400, 'BAD_REQUEST', details, true);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized', details = null) {
    super(message, 401, 'UNAUTHORIZED', details, true);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden', details = null) {
    super(message, 403, 'FORBIDDEN', details, true);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource Not Found', details = null) {
    super(message, 404, 'NOT_FOUND', details, true);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Conflict with existing state', details = null) {
    super(message, 409, 'CONFLICT', details, true);
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Validation failed', details = null) {
    super(message, 422, 'VALIDATION_ERROR', details, true);
  }
}

export class RateLimitError extends AppError {
  constructor(message = 'Too many requests, please try again later', details = null) {
    super(message, 429, 'RATE_LIMIT_EXCEEDED', details, true);
  }
}

export class InternalServerError extends AppError {
  constructor(message = 'Internal server error', details = null) {
    super(message, 500, 'INTERNAL_SERVER_ERROR', details, false);
  }
}

export class BadGatewayError extends AppError {
  constructor(message = 'Bad Gateway', details = null) {
    super(message, 502, 'BAD_GATEWAY', details, true);
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(message = 'Service Unavailable', details = null) {
    super(message, 503, 'SERVICE_UNAVAILABLE', details, true);
  }
}

export class GatewayTimeoutError extends AppError {
  constructor(message = 'Gateway Timeout', details = null) {
    super(message, 504, 'GATEWAY_TIMEOUT', details, true);
  }
}

/**
 * Standardize error responses across API Gateway and backend services.
 * @param {Error|AppError} error
 * @param {string} [correlationId]
 * @returns {object} JSON payload formatted for standard client response
 */
export function formatErrorResponse(error, correlationId = null) {
  const isAppError = error instanceof AppError;
  const statusCode = isAppError ? error.statusCode : 500;
  const code = isAppError ? error.errorCode : 'INTERNAL_SERVER_ERROR';
  const message = error.isOperational || isAppError
    ? error.message
    : 'An unexpected internal error occurred';

  return {
    success: false,
    error: {
      code,
      message,
      statusCode,
      details: isAppError ? error.details : null,
      timestamp: isAppError ? error.timestamp : new Date().toISOString(),
      ...(correlationId ? { correlationId } : {})
    }
  };
}

