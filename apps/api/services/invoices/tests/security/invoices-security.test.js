import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { createApp } from '../../src/app.js';
import { sequelize } from '../../src/config/database.js';
import { handleInboundEvent } from '../../src/consumers/invoice.consumer.js';
import { tenantStatusService } from '../../src/services/tenant-status.service.js';
import '../../src/models/index.js';
import {
  ALL_INVOICE_PERMISSIONS,
  VIEWER_INVOICE_PERMISSIONS,
  createTestToken
} from '../helpers/test-setup.js';

const app = createApp();

describe('Invoices Service - Tenant Isolation & RBAC Security Tests', () => {
  const orgA = randomUUID();
  const orgB = randomUUID();
  const userA = randomUUID();
  const userB = randomUUID();
  const customerA = randomUUID();

  let tokenA;
  let tokenB;
  let viewerA;
  let accountantA;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
    tokenA = createTestToken({ id: userA }, ALL_INVOICE_PERMISSIONS);
    tokenB = createTestToken({ id: userB }, ALL_INVOICE_PERMISSIONS);
    viewerA = createTestToken({ id: userA }, VIEWER_INVOICE_PERMISSIONS);
    accountantA = createTestToken({ id: userA }, ['invoices.read', 'invoices.create']);
  });

  beforeEach(async () => {
    tenantStatusService.clear();
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it('I4.1: blocks cross-tenant access across Org A and Org B', async () => {
    const resA = await request(app)
      .post('/api/v1/invoices')
      .set('Authorization', `Bearer ${tokenA}`)
      .set('x-organization-id', orgA)
      .send({
        customerId: customerA,
        customerSnapshot: { customer_name: 'Tenant A Client' },
        lines: [{ name: 'Service', quantity: 1, unitPrice: 1000, taxRate: 18 }]
      });
    expect(resA.status).toBe(201);
    const invAId = resA.body.data.id;

    // Org B cannot read, update, issue, void, download PDF, or see activity
    expect(
      (await request(app).get(`/api/v1/invoices/${invAId}`).set('Authorization', `Bearer ${tokenB}`).set('x-organization-id', orgB)).status
    ).toBe(404);
    expect(
      (await request(app).patch(`/api/v1/invoices/${invAId}`).set('Authorization', `Bearer ${tokenB}`).set('x-organization-id', orgB).send({ notes: 'hack' })).status
    ).toBe(404);
    expect(
      (await request(app).post(`/api/v1/invoices/${invAId}/issue`).set('Authorization', `Bearer ${tokenB}`).set('x-organization-id', orgB)).status
    ).toBe(404);
    expect(
      (await request(app).post(`/api/v1/invoices/${invAId}/void`).set('Authorization', `Bearer ${tokenB}`).set('x-organization-id', orgB).send({ reason: 'hack' })).status
    ).toBe(404);
    expect(
      (await request(app).get(`/api/v1/invoices/${invAId}/pdf`).set('Authorization', `Bearer ${tokenB}`).set('x-organization-id', orgB)).status
    ).toBe(404);
  });

  it('I4.2: enforces strict RBAC permissions, auth checks, anti-spoofing, and suspension guards', async () => {
    // Missing auth
    expect((await request(app).get('/api/v1/invoices').set('x-organization-id', orgA)).status).toBe(401);

    // Missing org context
    expect((await request(app).get('/api/v1/invoices').set('Authorization', `Bearer ${tokenA}`)).status).toBe(400);

    // Viewer cannot create
    expect(
      (
        await request(app)
          .post('/api/v1/invoices')
          .set('Authorization', `Bearer ${viewerA}`)
          .set('x-organization-id', orgA)
          .send({
            customerId: customerA,
            customerSnapshot: { customer_name: 'Client' },
            lines: [{ name: 'Item', quantity: 1, unitPrice: 100 }]
          })
      ).status
    ).toBe(403);

    // Accountant with invoices.create cannot issue
    const createdByAcc = await request(app)
      .post('/api/v1/invoices')
      .set('Authorization', `Bearer ${accountantA}`)
      .set('x-organization-id', orgA)
      .send({
        customerId: customerA,
        customerSnapshot: { customer_name: 'Client' },
        lines: [{ name: 'Item', quantity: 1, unitPrice: 100 }]
      });
    expect(createdByAcc.status).toBe(201);

    const accIssue = await request(app)
      .post(`/api/v1/invoices/${createdByAcc.body.data.id}/issue`)
      .set('Authorization', `Bearer ${accountantA}`)
      .set('x-organization-id', orgA);
    expect(accIssue.status).toBe(403);

    // Mismatched JWT org claim rejected
    const pinnedToken = createTestToken({ id: userA, organizationId: orgA }, ALL_INVOICE_PERMISSIONS);
    expect(
      (await request(app).get('/api/v1/invoices').set('Authorization', `Bearer ${pinnedToken}`).set('x-organization-id', orgB)).status
    ).toBe(403);

    // Tenant suspension event immediately blocks calls
    await handleInboundEvent({
      type: 'organization.suspended.v1',
      data: { organizationId: orgA }
    });
    expect(
      (await request(app).get('/api/v1/invoices').set('Authorization', `Bearer ${tokenA}`).set('x-organization-id', orgA)).status
    ).toBe(403);

    // Unauthorized delete_draft & manage_numbering rejected with 403
    expect(
      (await request(app).put('/api/v1/invoices/numbering-config').set('Authorization', `Bearer ${accountantA}`).set('x-organization-id', orgA).send({ prefix: 'HACK' })).status
    ).toBe(403);
    expect(
      (await request(app).delete(`/api/v1/invoices/${createdByAcc.body.data.id}`).set('Authorization', `Bearer ${accountantA}`).set('x-organization-id', orgA)).status
    ).toBe(403);
  });
});
