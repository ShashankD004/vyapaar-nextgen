import pino from 'pino';
import { pinoHttp } from 'pino-http';
import { config } from '../config/index.js';

// Base Pino logger instance with strict redaction of sensitive credentials
export const logger = pino({
  name: config.serviceName,
  level: config.isTest ? 'silent' : config.logLevel,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'req.headers["set-cookie"]',
      'req.headers["x-api-key"]',
      'body.password',
      'body.token',
      'body.secret',
      'body.refreshToken'
    ],
    censor: '[REDACTED]'
  },
  timestamp: pino.stdTimeFunctions.isoTime
});

// HTTP Request logging middleware using pino-http
export const requestLogger = pinoHttp({
  logger,
  customProps: (req) => ({
    correlationId: req.correlationId || 'unknown'
  }),
  customLogLevel: (req, res, err) => {
    if (res.statusCode >= 500 || err) return 'error';
    if (res.statusCode >= 400) return 'warn';
    return 'info';
  },
  customSuccessMessage: (req, res) => `${req.method} ${req.url} - ${res.statusCode}`,
  customErrorMessage: (req, res, err) => `${req.method} ${req.url} failed: ${err.message}`
});
