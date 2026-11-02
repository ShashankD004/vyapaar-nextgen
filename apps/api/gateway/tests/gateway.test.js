import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import express from 'express';
import { createApp } from '../src/app.js';
import { createRateLimiter } from '../src/middleware/rate-limiter.js';
import { sanitizeForwardHeaders } from '../src/services/service-proxy.js';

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

  test('GET /api/v1 returns 200 with API v1 directory info', async () => {
    const res = await request(app).get('/api/v1');

    assert.equal(res.status, 200);
    assert.equal(res.body.name, 'Vyapaar NextGEN API');
    assert.equal(res.body.version, 'v1');
    assert.equal(res.body.status, 'operational');
    assert.equal(res.body.documentation, '/api/v1/docs');
    assert.equal(res.body.activeServicesCount, 0); // Module 1: no fake microservice routes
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

  test('Header sanitizer strips untrusted client headers', () => {
    const mockReq = {
      headers: {
        'authorization': 'Bearer token-123',
        'x-organization-id': 'org-spoofed-attacker',
        'x-tenant-id': 'tenant-spoofed',
        'content-type': 'application/json',
        'host': 'evil.com',
        'cookie': 'session=abc'
      },
      correlationId: 'trace-verified-111'
    };

    const sanitized = sanitizeForwardHeaders(mockReq);

    // Allowed headers
    assert.equal(sanitized['authorization'], 'Bearer token-123');
    assert.equal(sanitized['content-type'], 'application/json');
    assert.equal(sanitized['x-correlation-id'], 'trace-verified-111');

    // Forbidden / spoofable headers must be absent
    assert.equal(sanitized['x-organization-id'], undefined);
    assert.equal(sanitized['x-tenant-id'], undefined);
    assert.equal(sanitized['host'], undefined);
    assert.equal(sanitized['cookie'], undefined);
  });
});
