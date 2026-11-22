import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { sequelize } from '../../src/config/database.js';
import { config } from '../../src/config/env.js';
import { TenantStatusService } from '../../src/services/tenant-status.service.js';

describe('Reconciliation Microservice — Multi-Tenant Isolation & RBAC Security Suite', () => {
  let app;
  const orgA = crypto.randomUUID();
  const orgB = crypto.randomUUID();
  const userA = crypto.randomUUID();
  const userB = crypto.randomUUID();
  const viewerUserA = crypto.randomUUID();

  let tokenOrgA;
  let tokenOrgB;
  let tokenViewerOrgA;

  beforeAll(async () => {
    app = createApp();
    await sequelize.sync({ force: true });

    tokenOrgA = jwt.sign(
      {
        sub: userA,
        email: 'lead-a@vyapaar.test',
        role: 'business_owner',
        organizationId: orgA,
        permissions: [
          'reconciliation.read',
          'reconciliation.create',
          'reconciliation.approve',
          'reconciliation.bank_accounts.manage',
          'reconciliation.statements.upload',
          'reconciliation.statements.process',
          'reconciliation.matches.view',
          'reconciliation.matches.create',
          'reconciliation.matches.approve',
          'reconciliation.matches.reverse',
          'reconciliation.exceptions.manage',
          'reconciliation.sessions.complete',
          'reconciliation.sessions.approve',
          'reconciliation.reports.export'
        ]
      },
      config.jwt.secret,
      { algorithm: 'HS256', issuer: config.jwt.issuer, audience: config.jwt.audience }
    );

    tokenOrgB = jwt.sign(
      {
        sub: userB,
        email: 'lead-b@vyapaar.test',
        role: 'business_owner',
        organizationId: orgB,
        permissions: [
          'reconciliation.read',
          'reconciliation.create',
          'reconciliation.approve',
          'reconciliation.bank_accounts.manage',
          'reconciliation.statements.upload',
          'reconciliation.statements.process',
          'reconciliation.matches.view',
          'reconciliation.matches.create',
          'reconciliation.matches.approve',
          'reconciliation.matches.reverse',
          'reconciliation.exceptions.manage',
          'reconciliation.reports.export'
        ]
      },
      config.jwt.secret,
      { algorithm: 'HS256', issuer: config.jwt.issuer, audience: config.jwt.audience }
    );

    tokenViewerOrgA = jwt.sign(
      {
        sub: viewerUserA,
        email: 'viewer-a@vyapaar.test',
        role: 'viewer',
        organizationId: orgA,
        permissions: ['reconciliation.matches.view', 'reconciliation.read'] // Viewer lacks manage permissions
      },
      config.jwt.secret,
      { algorithm: 'HS256', issuer: config.jwt.issuer, audience: config.jwt.audience }
    );
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it('SEC-1: rejects requests without Authorization header (401 Unauthorized)', async () => {
    const res = await request(app)
      .get('/api/v1/reconciliation/bank-accounts')
      .set('X-Organization-Id', orgA);

    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
  });

  it('SEC-2: rejects requests without X-Organization-Id header (400 Bad Request)', async () => {
    const res = await request(app)
      .get('/api/v1/reconciliation/bank-accounts')
      .set('Authorization', `Bearer ${tokenOrgA}`);

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it('SEC-3: enforces deny-by-default RBAC for viewer role without manage permissions (403 Forbidden)', async () => {
    const res = await request(app)
      .post('/api/v1/reconciliation/bank-accounts')
      .set('Authorization', `Bearer ${tokenViewerOrgA}`)
      .set('X-Organization-Id', orgA)
      .send({
        account_name: 'Unauthorized Account Attempt',
        bank_name: 'Test Bank',
        account_number: '123456789012'
      });

    expect(res.status).toBe(403);
    expect(res.body.error).toBeDefined();
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  let orgAAccountId;
  it('SEC-4: strictly isolates tenant resources — Org B cannot view Org A bank accounts', async () => {
    // Org A creates a bank account
    const createRes = await request(app)
      .post('/api/v1/reconciliation/bank-accounts')
      .set('Authorization', `Bearer ${tokenOrgA}`)
      .set('X-Organization-Id', orgA)
      .send({
        account_name: 'Org A Secret Vault',
        bank_name: 'SBI Bank',
        account_number: '987654321012',
        account_currency: 'INR'
      });

    expect(createRes.status).toBe(201);
    orgAAccountId = createRes.body.data.id;

    // Org B attempts to access Org A account directly
    const accessRes = await request(app)
      .get(`/api/v1/reconciliation/bank-accounts/${orgAAccountId}`)
      .set('Authorization', `Bearer ${tokenOrgB}`)
      .set('X-Organization-Id', orgB);

    expect(accessRes.status).toBe(404);
  });

  it('SEC-5: prevents tenant spoofing when JWT organizationId differs from header', async () => {
    const res = await request(app)
      .get('/api/v1/reconciliation/bank-accounts')
      .set('Authorization', `Bearer ${tokenOrgA}`)
      .set('X-Organization-Id', orgB); // Spoofing Org B header with Org A token

    expect(res.status).toBe(403);
    expect(res.body.error.message).toMatch(/Cross-tenant violation/i);
  });

  it('SEC-6: blocks all operations when organization is marked suspended (403 Forbidden)', async () => {
    // Suspend Org A
    await TenantStatusService.setSuspended(orgA, 'Non-payment of subscription dues');

    const res = await request(app)
      .get('/api/v1/reconciliation/bank-accounts')
      .set('Authorization', `Bearer ${tokenOrgA}`)
      .set('X-Organization-Id', orgA);

    expect(res.status).toBe(403);
    expect(res.body.error.message).toMatch(/suspended/i);

    // Reactivate for any subsequent runs
    await TenantStatusService.reactivate(orgA);
  });
});
