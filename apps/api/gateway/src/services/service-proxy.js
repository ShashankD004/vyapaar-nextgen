import { AppError } from '@vyapaar/shared';
import { logger } from '../middleware/request-logger.js';

// Allowed headers to forward downstream to microservices
const ALLOWED_FORWARD_HEADERS = new Set([
  'accept',
  'content-type',
  'authorization',
  'x-correlation-id'
]);

/**
 * Filter and sanitize request headers before proxying upstream.
 * Explicitly strips untrusted client-supplied headers such as x-organization-id or x-tenant-id.
 * @param {import('express').Request} req
 * @returns {Record<string, string>}
 */
export function sanitizeForwardHeaders(req) {
  const sanitized = {};

  for (const [key, value] of Object.entries(req.headers)) {
    const lowerKey = key.toLowerCase();
    if (ALLOWED_FORWARD_HEADERS.has(lowerKey) && typeof value === 'string') {
      sanitized[lowerKey] = value;
    }
  }

  // Ensure correlation ID is always forwarded
  if (req.correlationId) {
    sanitized['x-correlation-id'] = req.correlationId;
  }

  return sanitized;
}

/**
 * Creates an Express request handler to safely proxy requests to an internal microservice.
 * @param {object} serviceConfig
 * @param {string} serviceConfig.name - Name of upstream service
 * @param {string} serviceConfig.url - Base URL of upstream service
 * @param {number} serviceConfig.timeoutMs - Timeout threshold in milliseconds
 */
export function createServiceProxy(serviceConfig) {
  return async function proxyHandler(req, res, next) {
    const targetUrl = new URL(req.url, serviceConfig.url).toString();
    const headers = sanitizeForwardHeaders(req);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), serviceConfig.timeoutMs);

    try {
      const fetchOptions = {
        method: req.method,
        headers,
        signal: controller.signal
      };

      if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body) {
        fetchOptions.body = JSON.stringify(req.body);
      }

      const upstreamResponse = await fetch(targetUrl, fetchOptions);
      clearTimeout(timeout);

      // Forward response status and headers
      res.status(upstreamResponse.status);
      const contentType = upstreamResponse.headers.get('content-type');
      if (contentType) {
        res.setHeader('content-type', contentType);
      }

      const responseData = await upstreamResponse.text();
      res.send(responseData);
    } catch (err) {
      clearTimeout(timeout);

      if (err.name === 'AbortError') {
        logger.error({
          service: serviceConfig.name,
          correlationId: req.correlationId,
          targetUrl
        }, `Upstream request timed out after ${serviceConfig.timeoutMs}ms`);

        return next(new AppError(`Gateway timeout: Upstream service '${serviceConfig.name}' did not respond in time`, 504, 'GATEWAY_TIMEOUT'));
      }

      logger.error({
        service: serviceConfig.name,
        correlationId: req.correlationId,
        targetUrl,
        error: err.message
      }, `Upstream connection failed`);

      return next(new AppError(`Bad gateway: Failed to reach upstream service '${serviceConfig.name}'`, 502, 'BAD_GATEWAY'));
    }
  };
}
