import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import request from 'supertest';
import express from 'express';
import { createApp } from '../src/app.js';
import { createRateLimiter } from '../src/middleware/rate-limiter.js';
import { sanitizeForwardHeaders, createServiceProxy } from '../src/services/service-proxy.js';

describe('API Gateway — Core Endpoints & Functionality', () => {
  const app = createApp({ enableRateLimiting: false });

  test('GET /health returns 200 with liveness details', async () => {
    const res = await request(app).get('/health');

    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.service, 'api-gateway');
    assert.ok(res.body.version);
    assert.ok(res.body.timestamp);
    assert.ok(typeof res.body.uptimeSeconds === 'number');
    assert.ok(res.body.memory);
    assert.ok(res.headers['x-correlation-id']);
  });

  test('GET /ready returns 200 with readiness checks', async () => {
    const res = await request(app).get('/ready');

    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ready');
    assert.equal(res.body.ready, true);
    assert.ok(res.body.checks);
    assert.equal(res.body.checks.configuration.status, 'ok');
    assert.ok(res.body.checks.memory);
    assert.ok(res.body.checks.uptime);
  });

  test('GET / returns 200 with gateway root metadata', async () => {
    const res = await request(app).get('/');

    assert.equal(res.status, 200);
    assert.equal(res.body.name, 'Vyapaar NextGEN API Gateway');
    assert.equal(res.body.status, 'operational');
    assert.equal(res.body.health, '/health');
    assert.equal(res.body.readiness, '/ready');
    assert.equal(res.body.api, '/api/v1');
    assert.equal(res.body.documentation, '/api/v1/docs');
  });

  test('GET /api/v1 returns 200 with active services in service directory', async () => {
    const res = await request(app).get('/api/v1');

    assert.equal(res.status, 200);
    assert.equal(res.body.name, 'Vyapaar NextGEN API');
    assert.equal(res.body.version, 'v1');
    assert.equal(res.body.status, 'operational');
    assert.equal(res.body.documentation, '/api/v1/docs');
    assert.equal(res.body.activeServicesCount, 22);
    const serviceNames = res.body.services.map((s) => s.name);
    assert.ok(serviceNames.includes('credit-note-service'));
    assert.ok(serviceNames.includes('export-service'));
    assert.ok(serviceNames.includes('reporting-service'));
    assert.ok(serviceNames.includes('workflow-service'));
    assert.ok(serviceNames.includes('storage-service'));
    assert.ok(serviceNames.includes('subscription-service'));
    assert.ok(serviceNames.includes('platform-admin-service'));
    assert.ok(serviceNames.includes('auth-service'));
    assert.ok(serviceNames.includes('organization-service'));
    assert.ok(serviceNames.includes('access-control-service'));
    assert.ok(serviceNames.includes('customer-service'));
    assert.ok(serviceNames.includes('products-service'));
    assert.ok(serviceNames.includes('invoice-service'));
    assert.ok(serviceNames.includes('payment-service'));
    assert.ok(serviceNames.includes('reconciliation-service'));
    assert.ok(serviceNames.includes('collections-service'));
    assert.ok(serviceNames.includes('communications-service'));
    assert.ok(serviceNames.includes('intelligence-service'));
  });

  test('GET /api/v1/docs/openapi.json returns raw OpenAPI 3.0 specification', async () => {
    const res = await request(app).get('/api/v1/docs/openapi.json');

    assert.equal(res.status, 200);
    assert.equal(res.body.openapi, '3.0.3');
    assert.equal(res.body.info.title, 'Vyapaar NextGEN — API Gateway');
    assert.ok(res.body.paths['/health']);
    assert.ok(res.body.paths['/ready']);
  });

  test('GET /api/v1/docs/ serves Swagger UI HTML documentation', async () => {
    const res = await request(app).get('/api/v1/docs/');

    assert.equal(res.status, 200);
    assert.ok(res.headers['content-type'].includes('text/html'));
    assert.ok(res.text.includes('swagger-ui'));
  });

  test('GET unmatched route returns 404 with standard error structure', async () => {
    const res = await request(app).get('/api/v1/non-existent-endpoint');

    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'NOT_FOUND');
    assert.equal(res.body.error.statusCode, 404);
    assert.ok(res.body.error.message.includes('Endpoint not found'));
    assert.ok(res.body.error.correlationId);
  });

  test('POST malformed JSON body returns 400 with syntax error message', async () => {
    const res = await request(app)
      .post('/api/v1')
      .set('Content-Type', 'application/json')
      .send('{ "broken": json-without-quotes }');

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'BAD_REQUEST');
    assert.ok(res.body.error.message.includes('Malformed JSON'));
  });
});

describe('API Gateway — Security, Correlation & Middleware', () => {
  const app = createApp({ enableRateLimiting: false });

  test('CORS allows requests from verified origin', async () => {
    const res = await request(app)
      .get('/health')
      .set('Origin', 'http://localhost:5173');

    assert.equal(res.status, 200);
    assert.equal(res.headers['access-control-allow-origin'], 'http://localhost:5173');
    assert.equal(res.headers['access-control-allow-credentials'], 'true');
  });

  test('CORS rejects requests from untrusted origins', async () => {
    const res = await request(app)
      .get('/health')
      .set('Origin', 'https://unauthorized-attacker.example.com');

    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'FORBIDDEN');
    assert.ok(res.body.error.message.includes('CORS policy'));
  });

  test('Correlation ID is preserved when supplied by client', async () => {
    const customCorrelationId = 'client-trace-id-998877';
    const res = await request(app)
      .get('/health')
      .set('x-correlation-id', customCorrelationId);

    assert.equal(res.status, 200);
    assert.equal(res.headers['x-correlation-id'], customCorrelationId);
  });

  test('Correlation ID is auto-generated when omitted by client', async () => {
    const res = await request(app).get('/health');

    assert.equal(res.status, 200);
    assert.ok(res.headers['x-correlation-id']);
    assert.match(res.headers['x-correlation-id'], /^[0-9a-f-]{36}$/);
  });

  test('Rate limiting enforces request threshold and returns 429', async () => {
    const testApp = express();
    testApp.use(createRateLimiter({ windowMs: 10000, max: 2 }));
    testApp.get('/test-rate', (req, res) => res.json({ ok: true }));

    // Request 1: OK
    const r1 = await request(testApp).get('/test-rate');
    assert.equal(r1.status, 200);

    // Request 2: OK
    const r2 = await request(testApp).get('/test-rate');
    assert.equal(r2.status, 200);

    // Request 3: Blocked (Rate limit exceeded)
    const r3 = await request(testApp).get('/test-rate');
    assert.equal(r3.status, 429);
    assert.equal(r3.body.success, false);
    assert.equal(r3.body.error.code, 'RATE_LIMIT_EXCEEDED');
  });

  test('Header sanitizer strips untrusted client headers and preserves allowed', () => {
    const mockReq = {
      headers: {
        authorization: 'Bearer token-123',
        'x-organization-id': 'org-spoofed-attacker',
        'x-tenant-id': 'tenant-spoofed',
        'content-type': 'application/json',
        host: 'evil.com',
        cookie: 'session=abc',
        'user-agent': 'VyapaarTestAgent/1.0'
      },
      correlationId: 'trace-verified-111'
    };

    const sanitized = sanitizeForwardHeaders(mockReq);

    // Allowed headers
    assert.equal(sanitized['authorization'], 'Bearer token-123');
    assert.equal(sanitized['content-type'], 'application/json');
    assert.equal(sanitized['x-correlation-id'], 'trace-verified-111');
    assert.equal(sanitized['user-agent'], 'VyapaarTestAgent/1.0');

    // Forbidden / spoofable headers must be absent
    assert.equal(sanitized['x-organization-id'], undefined);
    assert.equal(sanitized['x-tenant-id'], undefined);
    assert.equal(sanitized['host'], undefined);
    assert.equal(sanitized['cookie'], undefined);
  });
});

describe('API Gateway — Service Proxy Integration (Auth Service Routing)', () => {
  let mockAuthServer;
  let mockPort;
  let receivedHeaders = {};
  let receivedBody = null;

  before(async () => {
    // Spin up an ephemeral mock upstream Auth server
    await new Promise((resolve) => {
      mockAuthServer = http.createServer((req, res) => {
        receivedHeaders = req.headers;
        let body = '';
        req.on('data', (chunk) => { body += chunk; });
        req.on('end', () => {
          if (body) {
            try { receivedBody = JSON.parse(body); } catch { receivedBody = body; }
          }
          if (req.url === '/api/v1/auth/register') {
            res.writeHead(201, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: true, message: 'User registered via upstream mock' }));
          } else if (req.url === '/api/v1/auth/slow') {
            // Intentionally don't respond to trigger timeout
          } else {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: true, path: req.url }));
          }
        });
      });
      mockAuthServer.listen(0, '127.0.0.1', () => {
        mockPort = mockAuthServer.address().port;
        resolve();
      });
    });
  });

  after(async () => {
    if (mockAuthServer) {
      await new Promise((resolve) => mockAuthServer.close(resolve));
    }
  });

  test('successfully proxies POST request and forwards correlation ID to upstream auth service', async () => {
    const proxyApp = express();
    proxyApp.use(express.json());
    proxyApp.use((req, res, next) => {
      req.correlationId = 'trace-gw-test-456';
      next();
    });
    proxyApp.use('/api/v1/auth', createServiceProxy({
      name: 'auth-service',
      url: `http://127.0.0.1:${mockPort}`,
      timeoutMs: 3000
    }));

    const res = await request(proxyApp)
      .post('/api/v1/auth/register')
      .send({ email: 'test@example.com' });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.message, 'User registered via upstream mock');
    assert.equal(receivedHeaders['x-correlation-id'], 'trace-gw-test-456');
    assert.equal(receivedBody.email, 'test@example.com');
  });

  test('handles upstream connection failure with 503 Service Unavailable', async () => {
    const proxyApp = express();
    proxyApp.use(express.json());
    proxyApp.use((req, res, next) => {
      req.correlationId = 'trace-down-test';
      next();
    });
    // Port 59999 has no server running
    proxyApp.use('/api/v1/auth', createServiceProxy({
      name: 'auth-service',
      url: 'http://127.0.0.1:59999',
      timeoutMs: 1000
    }));
    proxyApp.use((err, req, res, _next) => {
      res.status(err.statusCode || 500).json({
        success: false,
        error: {
          code: err.errorCode,
          message: err.message
        }
      });
    });

    const res = await request(proxyApp).get('/api/v1/auth/health');

    assert.equal(res.status, 503);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'SERVICE_UNAVAILABLE');
    assert.ok(res.body.error.message.includes('unreachable'));
  });

  test('handles upstream timeout with 504 Gateway Timeout', async () => {
    const proxyApp = express();
    proxyApp.use(express.json());
    proxyApp.use((req, res, next) => {
      req.correlationId = 'trace-timeout-test';
      next();
    });
    proxyApp.use('/api/v1/auth', createServiceProxy({
      name: 'auth-service',
      url: `http://127.0.0.1:${mockPort}`,
      timeoutMs: 100 // Very short timeout
    }));
    proxyApp.use((err, req, res, _next) => {
      res.status(err.statusCode || 500).json({
        success: false,
        error: {
          code: err.errorCode,
          message: err.message
        }
      });
    });

    const res = await request(proxyApp).get('/api/v1/auth/slow');

    assert.equal(res.status, 504);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'GATEWAY_TIMEOUT');
    assert.ok(res.body.error.message.includes('did not respond in time'));
  });

  test('successfully proxies GET request to upstream organizations service', async () => {
    const proxyApp = express();
    proxyApp.use(express.json());
    proxyApp.use((req, res, next) => {
      req.correlationId = 'trace-gw-org-test';
      next();
    });
    proxyApp.use('/api/v1/organizations', createServiceProxy({
      name: 'organization-service',
      url: `http://127.0.0.1:${mockPort}`,
      timeoutMs: 3000
    }));

    const res = await request(proxyApp)
      .get('/api/v1/organizations')
      .set('Authorization', 'Bearer dummy-token');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.path, '/api/v1/organizations');
    assert.equal(receivedHeaders['x-correlation-id'], 'trace-gw-org-test');
    assert.equal(receivedHeaders['authorization'], 'Bearer dummy-token');
  });

  test('successfully proxies GET request to upstream access-control service', async () => {
    const proxyApp = express();
    proxyApp.use(express.json());
    proxyApp.use((req, res, next) => {
      req.correlationId = 'trace-gw-acl-test';
      next();
    });
    proxyApp.use('/api/v1/access-control', createServiceProxy({
      name: 'access-control-service',
      url: `http://127.0.0.1:${mockPort}`,
      timeoutMs: 3000
    }));

    const res = await request(proxyApp)
      .get('/api/v1/access-control/permissions')
      .set('Authorization', 'Bearer dummy-token');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.path, '/api/v1/access-control/permissions');
    assert.equal(receivedHeaders['x-correlation-id'], 'trace-gw-acl-test');
    assert.equal(receivedHeaders['authorization'], 'Bearer dummy-token');
  });

  test('successfully proxies GET request to upstream customers service', async () => {
    const proxyApp = express();
    proxyApp.use(express.json());
    proxyApp.use((req, res, next) => {
      req.correlationId = 'trace-gw-customer-test';
      next();
    });
    proxyApp.use('/api/v1/customers', createServiceProxy({
      name: 'customer-service',
      url: `http://127.0.0.1:${mockPort}`,
      timeoutMs: 3000
    }));

    const res = await request(proxyApp)
      .get('/api/v1/customers')
      .set('Authorization', 'Bearer dummy-token');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.path, '/api/v1/customers');
    assert.equal(receivedHeaders['x-correlation-id'], 'trace-gw-customer-test');
    assert.equal(receivedHeaders['authorization'], 'Bearer dummy-token');
  });

  test('successfully proxies GET request to upstream products service', async () => {
    const proxyApp = express();
    proxyApp.use(express.json());
    proxyApp.use((req, res, next) => {
      req.correlationId = 'trace-gw-products-test';
      next();
    });
    proxyApp.use('/api/v1/products', createServiceProxy({
      name: 'products-service',
      url: `http://127.0.0.1:${mockPort}`,
      timeoutMs: 3000
    }));

    const res = await request(proxyApp)
      .get('/api/v1/products')
      .set('Authorization', 'Bearer dummy-token');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.path, '/api/v1/products');
    assert.equal(receivedHeaders['x-correlation-id'], 'trace-gw-products-test');
    assert.equal(receivedHeaders['authorization'], 'Bearer dummy-token');
  });

  test('successfully proxies GET request to upstream invoices service', async () => {
    const proxyApp = express();
    proxyApp.use(express.json());
    proxyApp.use((req, res, next) => {
      req.correlationId = 'trace-gw-invoices-test';
      next();
    });
    proxyApp.use('/api/v1/invoices', createServiceProxy({
      name: 'invoice-service',
      url: `http://127.0.0.1:${mockPort}`,
      timeoutMs: 3000
    }));

    const res = await request(proxyApp)
      .get('/api/v1/invoices')
      .set('Authorization', 'Bearer dummy-token');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.path, '/api/v1/invoices');
    assert.equal(receivedHeaders['x-correlation-id'], 'trace-gw-invoices-test');
    assert.equal(receivedHeaders['authorization'], 'Bearer dummy-token');
  });

  test('successfully proxies GET request to upstream payments service', async () => {
    const proxyApp = express();
    proxyApp.use(express.json());
    proxyApp.use((req, res, next) => {
      req.correlationId = 'trace-gw-payments-test';
      next();
    });
    proxyApp.use('/api/v1/payments', createServiceProxy({
      name: 'payment-service',
      url: `http://127.0.0.1:${mockPort}`,
      timeoutMs: 3000
    }));

    const res = await request(proxyApp)
      .get('/api/v1/payments')
      .set('Authorization', 'Bearer dummy-token');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.path, '/api/v1/payments');
    assert.equal(receivedHeaders['x-correlation-id'], 'trace-gw-payments-test');
    assert.equal(receivedHeaders['authorization'], 'Bearer dummy-token');
  });

  test('successfully proxies GET request to upstream collections service', async () => {
    const proxyApp = express();
    proxyApp.use(express.json());
    proxyApp.use((req, res, next) => {
      req.correlationId = 'trace-gw-collections-test';
      next();
    });
    proxyApp.use('/api/v1/collections', createServiceProxy({
      name: 'collections-service',
      url: `http://127.0.0.1:${mockPort}`,
      timeoutMs: 3000
    }));

    const res = await request(proxyApp)
      .get('/api/v1/collections')
      .set('Authorization', 'Bearer dummy-token');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.path, '/api/v1/collections');
    assert.equal(receivedHeaders['x-correlation-id'], 'trace-gw-collections-test');
    assert.equal(receivedHeaders['authorization'], 'Bearer dummy-token');
  });

  test('successfully proxies GET request to upstream communications service', async () => {
    const proxyApp = express();
    proxyApp.use(express.json());
    proxyApp.use((req, res, next) => {
      req.correlationId = 'trace-gw-communications-test';
      next();
    });
    proxyApp.use('/api/v1/communications', createServiceProxy({
      name: 'communications-service',
      url: `http://127.0.0.1:${mockPort}`,
      timeoutMs: 3000
    }));

    const res = await request(proxyApp)
      .get('/api/v1/communications')
      .set('Authorization', 'Bearer dummy-token');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.path, '/api/v1/communications');
    assert.equal(receivedHeaders['x-correlation-id'], 'trace-gw-communications-test');
    assert.equal(receivedHeaders['authorization'], 'Bearer dummy-token');
  });

  test('successfully proxies GET request to upstream intelligence service', async () => {
    const proxyApp = express();
    proxyApp.use(express.json());
    proxyApp.use((req, res, next) => {
      req.correlationId = 'trace-gw-intelligence-test';
      next();
    });
    proxyApp.use('/api/v1/intelligence', createServiceProxy({
      name: 'intelligence-service',
      url: `http://127.0.0.1:${mockPort}`,
      timeoutMs: 3000
    }));

    const res = await request(proxyApp)
      .get('/api/v1/intelligence/dashboard')
      .set('Authorization', 'Bearer dummy-token');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.path, '/api/v1/intelligence/dashboard');
    assert.equal(receivedHeaders['x-correlation-id'], 'trace-gw-intelligence-test');
    assert.equal(receivedHeaders['authorization'], 'Bearer dummy-token');
  });
});
