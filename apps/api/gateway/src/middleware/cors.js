import cors from 'cors';
import { config } from '../config/index.js';
import { ForbiddenError } from '@vyapaar/shared';

export function configureCors() {
  const allowlist = config.corsOrigins;

  return cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (such as mobile apps, curl, or server-to-server)
      if (!origin) {
        return callback(null, true);
      }

      if (allowlist.includes('*') || allowlist.includes(origin)) {
        return callback(null, true);
      }

      callback(new ForbiddenError(`Origin '${origin}' not allowed by CORS policy`));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'x-organization-id',
      'x-correlation-id',
      'Accept',
      'Origin'
    ],
    exposedHeaders: ['x-correlation-id', 'RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset'],
    credentials: true,
    maxAge: 86400 // Cache preflight for 24 hours
  });
}
