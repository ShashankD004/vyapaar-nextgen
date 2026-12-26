import { GatewayTimeoutError, ServiceUnavailableError } from '@vyapaar/shared';
import { logger } from '../middleware/request-logger.js';

// Allowed headers to forward downstream to microservices
const ALLOWED_FORWARD_HEADERS = new Set([
  'accept',
  'content-type',
  'authorization',
  'x-correlation-id',
  'user-agent'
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
    const forwardPath = req.originalUrl || req.url;
    if (/\/internal(\/|$)/i.test(forwardPath)) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Internal endpoints are not accessible via the API Gateway' }
      });
    }
    const targetUrl = new URL(forwardPath, serviceConfig.url).toString();
    const headers = sanitizeForwardHeaders(req);
    if (headers.authorization && typeof req.headers['x-organization-id'] === 'string') {
      headers['x-organization-id'] = req.headers['x-organization-id'];
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), serviceConfig.timeoutMs);

    try {
      const fetchOptions = {
        method: req.method,
        headers,
        signal: controller.signal
      };

      if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body && Object.keys(req.body).length > 0) {
        fetchOptions.body = JSON.stringify(req.body);
      }

      const upstreamResponse = await fetch(targetUrl, fetchOptions);
      clearTimeout(timeout);

      // Forward response status and safe headers
      res.status(upstreamResponse.status);
      const contentType = upstreamResponse.headers.get('content-type');
      if (contentType) {
        res.setHeader('content-type', contentType);
      }
      const contentDisposition = upstreamResponse.headers.get('content-disposition');
      if (contentDisposition) {
        res.setHeader('content-disposition', contentDisposition);
      }

      const responseBuffer = Buffer.from(await upstreamResponse.arrayBuffer());
      res.send(responseBuffer);
    } catch (err) {
      clearTimeout(timeout);

      if (err.name === 'AbortError') {
        logger.error({
          service: serviceConfig.name,
          correlationId: req.correlationId,
          targetUrl
        }, `Upstream request timed out after ${serviceConfig.timeoutMs}ms`);

        return next(new GatewayTimeoutError(`Gateway timeout: Upstream service '${serviceConfig.name}' did not respond in time`));
      }

      logger.error({
        service: serviceConfig.name,
        correlationId: req.correlationId,
        targetUrl,
        error: err.message
      }, `Upstream connection failed`);

      return next(new ServiceUnavailableError(`Service unavailable: Upstream service '${serviceConfig.name}' is currently unreachable`));
    }
  };
}
