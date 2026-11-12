import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { createApp } from '../../src/app.js';
import { sequelize } from '../../src/config/database.js';
import { validateEventEnvelope } from '@vyapaar/shared';
import {
  Customer,
  CustomerContact,
  CustomerAddress,
  CustomerTag,
  CustomerTagAssignment,
  CustomerNote,
  CustomerActivity,
  CustomerCodeSequence,
  OutboxEvent
} from '../../src/models/index.js';
import { createTestToken } from '../helpers/test-setup.js';

describe('Customers Microservice — Concurrency, Outbox Events, Bulk & Health Integration (V8-V9)', () => {
  const app = createApp();
  const orgId = randomUUID();
  const token = createTestToken({ id: randomUUID(), email: 'ops@vyapaar.example', role: 'admin' });

  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  beforeEach(async () => {
    await OutboxEvent.destroy({ where: {} });
    await CustomerActivity.destroy({ where: {} });
    await CustomerNote.destroy({ where: {} });
    await CustomerTagAssignment.destroy({ where: {} });
    await CustomerTag.destroy({ where: {} });
    await CustomerAddress.destroy({ where: {} });
    await CustomerContact.destroy({ where: {} });
    await Customer.destroy({ where: {} });
    await CustomerCodeSequence.destroy({ where: {} });
  });

  it('GET /health and /api/v1/customers/docs/openapi.json return operational specs', async () => {
    const health = await request(app).get('/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');
    expect(health.body.service).toBe('customers-service');

    const docs = await request(app).get('/api/v1/customers/docs/openapi.json');
    expect(docs.status).toBe(200);
    expect(docs.body.openapi).toBe('3.0.3');
  });

  it('V8. Concurrency: simultaneous customer creations generate strictly unique sequential customer codes', async () => {
    const count = 10;
    const requests = Array.from({ length: count }, (_, idx) =>
      request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ customerName: `Concurrent Customer ${idx + 1}` })
    );

    const responses = await Promise.all(requests);
    for (const r of responses) {
      expect(r.status).toBe(201);
    }

    const codes = responses.map((r) => r.body.data.customer_code).sort();
    const uniqueCodes = new Set(codes);
    expect(uniqueCodes.size).toBe(count);
    expect(codes[0]).toBe('CUS-000001');
    expect(codes[count - 1]).toBe('CUS-000010');
  });

  it('V8. Concurrency: simultaneous primary contact changes preserve invariant of at most one active primary', async () => {
    const cust = await request(app)
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Organization-Id', orgId)
      .send({ customerName: 'Concurrent Contact Cust' });
    const custId = cust.body.data.id;

    const contactIds = [];
    for (let i = 0; i < 4; i++) {
      const c = await request(app)
        .post(`/api/v1/customers/${custId}/contacts`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ contactName: `Contact ${i + 1}`, isPrimary: i === 0 });
      contactIds.push(c.body.data.id);
    }

    // Concurrently promote contacts 2, 3, and 4 to primary
    const updates = contactIds.slice(1).map((cid) =>
      request(app)
        .patch(`/api/v1/customers/${custId}/contacts/${cid}/primary`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
    );

    const results = await Promise.all(updates);
    for (const r of results) {
      expect(r.status).toBe(200);
    }

    const contactsList = await request(app)
      .get(`/api/v1/customers/${custId}/contacts`)
      .set('Authorization', `Bearer ${token}`)
      .set('X-Organization-Id', orgId);

    const activePrimaries = contactsList.body.data.filter((c) => c.is_primary);
    expect(activePrimaries.length).toBe(1);
  });

  it('V9. Transactional Outbox emits compliant CloudEvents v1.0 for customer lifecycle', async () => {
    const res = await request(app)
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Organization-Id', orgId)
      .set('X-Correlation-Id', 'corr-test-123')
      .send({ customerName: 'Outbox Verified Corp' });

    expect(res.status).toBe(201);
    const custId = res.body.data.id;

    await request(app)
      .patch(`/api/v1/customers/${custId}/credit-terms`)
      .set('Authorization', `Bearer ${token}`)
      .set('X-Organization-Id', orgId)
      .send({ creditLimit: '100000.00', paymentTermsDays: 30 });

    const outbox = await OutboxEvent.findAll({ order: [['created_at', 'ASC']] });
    expect(outbox.length).toBe(2);
    expect(outbox[0].event_type).toBe('vyapaar.customer.created');
    expect(outbox[1].event_type).toBe('vyapaar.customer.credit_terms_updated');

    const payload = outbox[0].payload;
    expect(payload.eventType).toBe('customer.created.v1');
    expect(payload.organizationId).toBe(orgId);
    expect(payload.aggregateId).toBe(custId);
    expect(payload.correlationId).toBe('corr-test-123');
    const validation = validateEventEnvelope(payload);
    expect(validation.valid).toBe(true);
  });

  it('V9. Bulk customer creation handles partial failures safely and enforces Idempotency-Key', async () => {
    const idempotencyKey = 'batch-import-001';
    const payload = {
      customers: [
        { customerName: 'Valid Bulk One', email: 'one@bulk.example' },
        { customerName: 'X', gstin: 'BAD_GST' }, // Invalid row
        { customerName: 'Valid Bulk Two', currency: 'USD' }
      ]
    };

    const res1 = await request(app)
      .post('/api/v1/customers/bulk')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Organization-Id', orgId)
      .set('Idempotency-Key', idempotencyKey)
      .send(payload);

    expect(res1.status).toBe(200);
    expect(res1.body.data.total).toBe(3);
    expect(res1.body.data.succeeded).toBe(2);
    expect(res1.body.data.failed).toBe(1);

    // Repeat with same Idempotency-Key should replay cached response without creating duplicates
    const res2 = await request(app)
      .post('/api/v1/customers/bulk')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Organization-Id', orgId)
      .set('Idempotency-Key', idempotencyKey)
      .send(payload);

    expect(res2.status).toBe(200);
    expect(res2.body.data.idempotentReplay).toBe(true);

    const totalCustomers = await Customer.count({ where: { organization_id: orgId } });
    expect(totalCustomers).toBe(2);
  });

  it('V8. Duplicate Prevention & Transaction Rollback: rolls back entire customer creation if embedded child fails', async () => {
    // 1. Failing embedded contact (invalid email) must roll back customer + code sequence + activity + outbox
    const failRes = await request(app)
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Organization-Id', orgId)
      .send({
        customerName: 'Rollback Check Corp',
        contacts: [{ contactName: 'Bad Contact', email: 'not-valid-email' }]
      });

    expect(failRes.status).toBe(422);
    expect(await Customer.count({ where: { organization_id: orgId } })).toBe(0);
    expect(await CustomerActivity.count({ where: { organization_id: orgId } })).toBe(0);
    expect(await OutboxEvent.count()).toBe(0);

    // 2. Duplicate tag assignment does not create duplicate records
    const cRes = await request(app)
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Organization-Id', orgId)
      .send({ customerName: 'Tag Idempotency Corp' });
    const tRes = await request(app)
      .post('/api/v1/customers/tags')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Organization-Id', orgId)
      .send({ tagName: 'Enterprise' });

    await request(app)
      .post(`/api/v1/customers/${cRes.body.data.id}/tags`)
      .set('Authorization', `Bearer ${token}`)
      .set('X-Organization-Id', orgId)
      .send({ tagId: tRes.body.data.id });

    await request(app)
      .post(`/api/v1/customers/${cRes.body.data.id}/tags`)
      .set('Authorization', `Bearer ${token}`)
      .set('X-Organization-Id', orgId)
      .send({ tagId: tRes.body.data.id });

    const assignCount = await CustomerTagAssignment.count({
      where: { organization_id: orgId, customer_id: cRes.body.data.id, tag_id: tRes.body.data.id }
    });
    expect(assignCount).toBe(1);
  });
});
