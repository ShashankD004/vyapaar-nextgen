import express from 'express';
import helmet from 'helmet';
import { correlationIdMiddleware } from './middleware/correlation-id.js';
import { requestLogger } from './middleware/request-logger.js';
import { configureCors } from './middleware/cors.js';
import { globalRateLimiter, writeRateLimiter, authRateLimiter } from './middleware/rate-limiter.js';
import { safeJsonParser } from './middleware/json-parser.js';
import { notFoundHandler } from './middleware/not-found.js';
import { errorHandler } from './middleware/error-handler.js';
import { rootRouter } from './routes/index.js';
import { config } from './config/index.js';

/**
 * Creates and configures the Express application for the API Gateway.
 * @param {object} [options={}]
 * @param {boolean} [options.enableRateLimiting=true]
 * @returns {import('express').Express}
 */
export function createApp(options = {}) {
  const { enableRateLimiting = true } = options;
  const app = express();

  // 1. Trust proxy if running behind load balancers/reverse proxies
  app.set('trust proxy', 1);

  // 2. Security headers via Helmet (configured to allow Swagger UI inline styles/scripts)
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:']
        }
      }
    })
  );

  // 3. CORS configuration with allowlist
  app.use(configureCors());

  // 4. Request correlation ID injection
  app.use(correlationIdMiddleware);

  // 5. Structured HTTP request logging (Pino)
  app.use(requestLogger);

  // 6. Tiered rate limiting (global read/browsing, mutating writes, and strict auth protection)
  if (enableRateLimiting) {
    app.use(globalRateLimiter);
    app.use(authRateLimiter);
    app.use(writeRateLimiter);
  }

  // 7. Safe JSON parsing with size limits and syntax error handler
  app.use(safeJsonParser);
  app.use(express.urlencoded({ extended: true, limit: config.bodyLimit }));

  // 8. Gateway routes
  app.use('/', rootRouter);

  // 9. 404 Not Found handler
  app.use(notFoundHandler);

  // 10. Centralized error handling
  app.use(errorHandler);

  return app;
}
