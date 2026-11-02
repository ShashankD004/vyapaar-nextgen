import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';

describe('Gateway - Health & Core Endpoints', () => {
  const app = createApp();

  test('GET /health returns 200 with ok status and node details', async () => {
    const res = await request(app).get('/health');

    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.service, 'api-gateway');
    assert.ok(res.body.version);
    assert.ok(res.body.timestamp);
    assert.ok(typeof res.body.uptimeSeconds === 'number');
    assert.ok(res.headers['x-correlation-id']);
  });

  test('GET / returns 200 with gateway info', async () => {
    const res = await request(app).get('/');

    assert.equal(res.status, 200);
    assert.equal(res.body.name, 'Vyapaar NextGEN API Gateway');
    assert.equal(res.body.status, 'operational');
  });

  test('GET /unknown-route returns 404 with structured error response', async () => {
    const res = await request(app).get('/unknown-route-12345');

    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'NOT_FOUND');
    assert.equal(res.body.error.statusCode, 404);
    assert.ok(res.body.error.message.includes('Endpoint not found'));
    assert.ok(res.body.error.correlationId);
  });
});

