import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { runMigrations } from '../../src/config/migrate.js';
import { config } from '../../src/config/env.js';
import { TenantStatusService } from '../../src/services/tenant-status.service.js';

describe('Collections Microservice — Security & Multi-Tenancy Tests', () => {
  let app;
  const orgA = '11111111-1111-4111-8111-111111111111';
  const orgB = '99999999-9999-4999-8999-999999999999';
  const userA = '22222222-2222-4222-8222-222222222222';

  const tokenOrgA = jwt.sign(
    {
      sub: userA,
      email: 'userA@orgA.test',
      organizationId: orgA,
      permissions: ['collections.read', 'collections.cases.create', 'collections.reports.view']
    },
    config.jwt.secret,
    { issuer: config.jwt.issuer, audience: config.jwt.audience }
  );

  const tokenNoPerms = jwt.sign(
    {
      sub: userA,
      email: 'viewer@orgA.test',
      organizationId: orgA,
      permissions: ['some.other.permission']
    },
    config.jwt.secret,
    { issuer: config.jwt.issuer, audience: config.jwt.audience }
  );

  beforeAll(async () => {
    await runMigrations();
    app = createApp();
  });

  it('SEC-1: Rejects requests missing Authorization header with 401 Unauthorized', async () => {
    const res = await request(app)
      .get('/api/v1/collections/cases')
      .set('X-Organization-Id', orgA);

    expect(res.status).toBe(401);
  });

  it('SEC-2: Rejects requests missing X-Organization-Id header with 400 Bad Request', async () => {
    const res = await request(app)
      .get('/api/v1/collections/cases')
      .set('Authorization', `Bearer ${tokenOrgA}`);

    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain('Missing mandatory X-Organization-Id header');
  });

  it('SEC-3: Rejects cross-tenant token mismatch (Token Org A with Org B header) with 403 Forbidden', async () => {
    const res = await request(app)
      .get('/api/v1/collections/cases')
      .set('Authorization', `Bearer ${tokenOrgA}`)
      .set('X-Organization-Id', orgB);

    expect(res.status).toBe(403);
    expect(res.body.error.message).toContain('Cross-tenant violation');
  });

  it('SEC-4: Rejects operations without required RBAC permissions with 403 Forbidden', async () => {
    const res = await request(app)
      .post('/api/v1/collections/cases')
      .set('Authorization', `Bearer ${tokenNoPerms}`)
      .set('X-Organization-Id', orgA)
      .send({
        customerId: '33333333-3333-4333-8333-333333333333'
      });

    expect(res.status).toBe(403);
    expect(res.body.error.message).toContain('Missing required permission');
  });

  it('SEC-5: Blocks operations for suspended organizations with 403 Forbidden', async () => {
    await TenantStatusService.setSuspended(orgA);

    const res = await request(app)
      .get('/api/v1/collections/cases')
      .set('Authorization', `Bearer ${tokenOrgA}`)
      .set('X-Organization-Id', orgA);

    expect(res.status).toBe(403);
    expect(res.body.error.message).toContain('Organization is suspended');

    // Reactivate for subsequent tests
    await TenantStatusService.reactivate(orgA);
  });
});
