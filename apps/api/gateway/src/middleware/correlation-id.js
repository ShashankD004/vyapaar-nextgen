import { randomUUID } from 'node:crypto';

/**
 * Middleware to extract or generate a unique correlation ID for every incoming request.
 * Sets the 'x-correlation-id' header on the response.
 */
export function correlationIdMiddleware(req, res, next) {
  const incomingId = req.headers['x-correlation-id'];
  const correlationId = (typeof incomingId === 'string' && incomingId.trim()) 
    ? incomingId.trim() 
    : randomUUID();

  req.correlationId = correlationId;
  res.setHeader('x-correlation-id', correlationId);
  next();
}
