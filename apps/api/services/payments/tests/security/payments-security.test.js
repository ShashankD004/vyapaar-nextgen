import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { sequelize } from '../../src/config/database.js';
import { config } from '../../src/config/env.js';
import { upstreamClientService } from '../../src/services/upstream-client.service.js';
import { tenantStatusService } from '../../src/services/tenant-status.service.js';

describe('Payments Microservice — Multi-Tenant Isolation & RBAC Security Suite', () => {
  let app;
  const orgA = crypto.randomUUID();
  const orgB = crypto.randomUUID();
  const userA = crypto.randomUUID();
  const userB = crypto.randomUUID();
  const suspendedUserId = crypto.randomUUID();

  let tokenOrgA;
  let tokenOrgB;
  let tokenViewerOrgA;
  let tokenSuspendedMember;

  beforeAll(async () => {
    app = createApp();
    await sequelize.sync({ force: true });

    tokenOrgA = jwt.sign(
      {
        sub: userA,
        email: 'owner-a@vyapaar.test',
        role: 'business_owner',
        organizationId: orgA,
        permissions: [
          'payments.read',
          'payments.create',
          'payments.record',
          'payments.allocate',
          'payments.reverse',
          'payments.refund',
          'payments.export',
          'payments.view_customer_history'
        ]
      },
      config.jwt.secret,
      { algorithm: 'HS256', issuer: config.jwt.issuer, audience: config.jwt.audience }
    );

    tokenOrgB = jwt.sign(
      {
        sub: userB,
        email: 'owner-b@vyapaar.test',
        role: 'business_owner',
        organizationId: orgB,
        permissions: [
          'payments.read',
          'payments.create',
          'payments.record',
          'payments.allocate',
          'payments.reverse',
          'payments.refund'
        ]
      },
      config.jwt.secret,
      { algorithm: 'HS256', issuer: config.jwt.issuer, audience: config.jwt.audience }
    );

    tokenViewerOrgA = jwt.sign(
      {
        sub: crypto.randomUUID(),
        email: 'viewer@vyapaar.test',
        role: 'viewer',
        organizationId: orgA,
        permissions: ['payments.read'] // Viewer only has read
      },
      config.jwt.secret,
      { algorithm: 'HS256', issuer: config.jwt.issuer, audience: config.jwt.audience }
    );

    tokenSuspendedMember = jwt.sign(
      {
        sub: suspendedUserId,
        email: 'suspended@vyapaar.test',
        role: 'accountant',
        organizationId: orgA,
        permissions: ['payments.read', 'payments.record']
      },
      config.jwt.secret,
      { algorithm: 'HS256', issuer: config.jwt.issuer, audience: config.jwt.audience }
    );

    await tenantStatusService.setMemberStatus(orgA, suspendedUserId, 'suspended');
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it('SEC-1: strictly isolates records — Org B cannot view Org A payments (returns 404)', async () => {
    const cusA = crypto.randomUUID();
    upstreamClientService.setMockCustomer(cusA, {
      id: cusA,
      organization_id: orgA,
      name: 'Tenant A Customer'
    });

    const createRes = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${tokenOrgA}`)
      .set('X-Organization-Id', orgA)
      .send({
        customerId: cusA,
        amount: '8000.00',
        paymentMethod: 'bank_transfer'
      });

    expect(createRes.status).toBe(201);
    const paymentId = createRes.body.data.id;

    // Org B attempts to read payment of Org A
    const leakRes = await request(app)
      .get(`/api/v1/payments/${paymentId}`)
      .set('Authorization', `Bearer ${tokenOrgB}`)
      .set('X-Organization-Id', orgB);

    expect(leakRes.status).toBe(404);
    expect(leakRes.body.error.code).toBe('NOT_FOUND');
  });

  it('SEC-2: prevents cross-tenant invoice allocation — cannot allocate Org A payment to Org B invoice', async () => {
    const cusA = crypto.randomUUID();
    upstreamClientService.setMockCustomer(cusA, {
      id: cusA,
      organization_id: orgA,
      name: 'Tenant A Customer'
    });

    const payRes = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${tokenOrgA}`)
      .set('X-Organization-Id', orgA)
      .send({
        customerId: cusA,
        amount: '5000.00',
        paymentMethod: 'bank_transfer'
      });

    const paymentId = payRes.body.data.id;

    const invOrgB = crypto.randomUUID();
    upstreamClientService.setMockInvoice(invOrgB, {
      id: invOrgB,
      organization_id: orgB, // BELONGS TO ORG B!
      invoice_number: 'INV-ORGB-001',
      grand_total: '5000.00',
      balance_due: '5000.00',
      currency: 'INR',
      status: 'issued'
    });

    // Attempt to allocate Org A payment to Org B invoice
    const hijackRes = await request(app)
      .post(`/api/v1/payments/${paymentId}/allocations`)
      .set('Authorization', `Bearer ${tokenOrgA}`)
      .set('X-Organization-Id', orgA)
      .send({
        allocations: [{ invoiceId: invOrgB, amount: '5000.00' }]
      });

    expect(hijackRes.status).toBe(400);
    expect(hijackRes.body.error.message).toContain('Invoice belongs to a different organization');
  });

  it('SEC-3: rejects JWT organization header spoofing with 403 Forbidden', async () => {
    const res = await request(app)
      .get('/api/v1/payments')
      .set('Authorization', `Bearer ${tokenOrgA}`)
      .set('X-Organization-Id', orgB); // token has orgA, but header asks for orgB

    expect(res.status).toBe(403);
    expect(res.body.error.message).toContain('Token organization does not match');
  });

  it('SEC-4: enforces deny-by-default RBAC — viewer cannot record or allocate payments (403 Forbidden)', async () => {
    const cusA = crypto.randomUUID();
    upstreamClientService.setMockCustomer(cusA, {
      id: cusA,
      organization_id: orgA,
      name: 'Tenant A Customer'
    });

    const writeRes = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${tokenViewerOrgA}`)
      .set('X-Organization-Id', orgA)
      .send({
        customerId: cusA,
        amount: '1000.00',
        paymentMethod: 'cash'
      });

    expect(writeRes.status).toBe(403);
    expect(writeRes.body.error.message).toContain('Access denied');
  });

  it('SEC-5: blocks requests from suspended organization members with 403 Forbidden', async () => {
    const res = await request(app)
      .get('/api/v1/payments')
      .set('Authorization', `Bearer ${tokenSuspendedMember}`)
      .set('X-Organization-Id', orgA);

    expect(res.status).toBe(403);
    expect(res.body.error.message).toContain('Organization membership is suspended');
  });

  it('SEC-6: blocks all operations when entire organization is suspended', async () => {
    const suspendedOrg = crypto.randomUUID();
    await tenantStatusService.suspendOrganization(suspendedOrg);

    const token = jwt.sign(
      {
        sub: crypto.randomUUID(),
        role: 'business_owner',
        organizationId: suspendedOrg,
        permissions: ['payments.read']
      },
      config.jwt.secret,
      { algorithm: 'HS256', issuer: config.jwt.issuer, audience: config.jwt.audience }
    );

    const res = await request(app)
      .get('/api/v1/payments')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Organization-Id', suspendedOrg);

    expect(res.status).toBe(403);
    expect(res.body.error.message).toContain('Organization is suspended');
  });
});
