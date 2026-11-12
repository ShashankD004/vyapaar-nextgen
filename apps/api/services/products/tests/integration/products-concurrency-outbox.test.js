import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { createApp } from '../../src/app.js';
import { sequelize } from '../../src/config/database.js';
import { seedSystemDefaults } from '../../src/config/seed-fn.js';
import { OutboxEvent } from '../../src/models/index.js';
import { createTestToken } from '../helpers/test-setup.js';

const app = createApp();

describe('Products Service - Concurrency, Outbox, Bulk & Health Integration Tests', () => {
  const orgId = randomUUID();
  const userId = randomUUID();
  let token;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
    await seedSystemDefaults();
    token = createTestToken({ id: userId });
  });

  beforeEach(async () => {
    await sequelize.sync({ force: true });
    await seedSystemDefaults();
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it('U8: generates unique collision-free SKUs under concurrent parallel creation requests', async () => {
    const requests = Array.from({ length: 8 }, (_, idx) =>
      request(app)
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${token}`)
        .set('x-organization-id', orgId)
        .send({
          name: `Concurrent Item ${idx + 1}`,
          sellingPrice: `${(idx + 1) * 100}.00`
        })
    );

    const responses = await Promise.all(requests);
    responses.forEach((res) => {
      expect(res.status).toBe(201);
    });

    const skus = responses.map((res) => res.body.data.sku).sort();
    expect(new Set(skus).size).toBe(8);
    expect(skus).toEqual([
      'PRD-000001',
      'PRD-000002',
      'PRD-000003',
      'PRD-000004',
      'PRD-000005',
      'PRD-000006',
      'PRD-000007',
      'PRD-000008'
    ]);
  });

  it('U9: records valid CloudEvents v1.0 outbox events, supports idempotent bulk import, and exposes health & OpenAPI', async () => {
    const bulkRes = await request(app)
      .post('/api/v1/products/bulk')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        items: [
          { name: 'Bulk Item A', sku: 'BULK-A', sellingPrice: 120.5 },
          { name: 'Bulk Item B', sku: 'BULK-B', sellingPrice: 240.0 }
        ]
      });

    expect(bulkRes.status).toBe(201);
    expect(bulkRes.body.data.createdCount).toBe(2);

    // Re-running with overlapping SKU skips idempotently
    const bulkRetry = await request(app)
      .post('/api/v1/products/bulk')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        items: [
          { name: 'Bulk Item A', sku: 'BULK-A', sellingPrice: 120.5 },
          { name: 'Bulk Item C', sku: 'BULK-C', sellingPrice: 360.0 }
        ]
      });

    expect(bulkRetry.status).toBe(201);
    expect(bulkRetry.body.data.createdCount).toBe(1);
    expect(bulkRetry.body.data.skippedCount).toBe(1);

    // Outbox events recorded transactionally
    const outboxRecords = await OutboxEvent.findAll({ where: { organization_id: orgId } });
    expect(outboxRecords.length).toBe(3);
    expect(outboxRecords[0].payload.specversion).toBe('1.0');
    expect(outboxRecords[0].payload.eventType).toBe('product.created.v1');

    // Health check & OpenAPI endpoints
    const healthRes = await request(app).get('/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.service).toBe('products-service');
    expect(healthRes.body.dependencies.database).toBe('connected');

    const docsRes = await request(app).get('/docs/openapi.json');
    expect(docsRes.status).toBe(200);
    expect(docsRes.body.openapi).toBe('3.0.3');
  });
});
