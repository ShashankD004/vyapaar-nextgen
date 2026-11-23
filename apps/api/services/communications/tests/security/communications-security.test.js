import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { runMigrations } from '../../src/config/migrate.js';
import { config } from '../../src/config/env.js';
import { TemplateService } from '../../src/services/template.service.js';

describe('Communications Microservice — Security & Multi-Tenancy Tests', () => {
  let app;
  const orgA = '11111111-aaaa-4111-8111-111111111111';
  const orgB = '22222222-bbbb-4222-8222-222222222222';

  let tokenOrgA;
  let tokenOrgB;
  let viewerTokenOrgA;

  beforeAll(async () => {
    await runMigrations();
    app = createApp();

    tokenOrgA = jwt.sign(
      {
        sub: '10000000-0000-0000-0000-000000000001',
        email: 'pranav.kulkarni@sahyadri.example.com',
        role: 'business_owner',
        organizationId: orgA,
        permissions: ['*']
      },
      config.jwt.accessSecret,
      { issuer: config.jwt.issuer, audience: config.jwt.audience }
    );

    tokenOrgB = jwt.sign(
      {
        sub: '20000000-0000-0000-0000-000000000002',
        email: 'aishwarya.patil@bharat-precision.example.com',
        role: 'business_owner',
        organizationId: orgB,
        permissions: ['*']
      },
      config.jwt.accessSecret,
      { issuer: config.jwt.issuer, audience: config.jwt.audience }
    );

    viewerTokenOrgA = jwt.sign(
      {
        sub: '30000000-0000-0000-0000-000000000003',
        email: 'akash.kamath@viewer.example.com',
        role: 'viewer',
        organizationId: orgA,
        permissions: ['communications.read'] // only read, no send
      },
      config.jwt.accessSecret,
      { issuer: config.jwt.issuer, audience: config.jwt.audience }
    );

    await TemplateService.seedDefaultTemplates(orgA);
    await TemplateService.seedDefaultTemplates(orgB);
  });

  it('SEC-1: Unauthenticated request returns 401 Unauthorized', async () => {
    const res = await request(app)
      .get('/api/v1/communications/messages')
      .set('X-Organization-Id', orgA);

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('SEC-2: Request missing X-Organization-Id returns 400 Bad Request', async () => {
    const res = await request(app)
      .get('/api/v1/communications/messages')
      .set('Authorization', `Bearer ${tokenOrgA}`);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('SEC-3: Token organization mismatch returns 403 Forbidden', async () => {
    const res = await request(app)
      .get('/api/v1/communications/messages')
      .set('Authorization', `Bearer ${tokenOrgA}`)
      .set('X-Organization-Id', orgB); // spoofing Org B with Org A token

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('SEC-4: Viewer without communications.send permission receives 403 Forbidden', async () => {
    const res = await request(app)
      .post('/api/v1/communications/messages')
      .set('Authorization', `Bearer ${viewerTokenOrgA}`)
      .set('X-Organization-Id', orgA)
      .send({
        recipientName: 'Vidya Acharya',
        recipientAddress: '9845099887',
        channel: 'sms',
        communicationType: 'custom_message',
        body: 'Unauthorized attempt'
      });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('SEC-5: Strict cross-tenant isolation: Tenant B cannot view or cancel Tenant A messages', async () => {
    // 1. Create message in Org A
    const createRes = await request(app)
      .post('/api/v1/communications/messages')
      .set('Authorization', `Bearer ${tokenOrgA}`)
      .set('X-Organization-Id', orgA)
      .send({
        recipientName: 'Manjunath Rao',
        recipientAddress: '9845011223',
        channel: 'sms',
        communicationType: 'custom_message',
        body: 'Important notice from Org A'
      });

    const msgIdOrgA = createRes.body.data.id;

    // 2. Tenant B attempts to read Tenant A's message -> 404 Not Found
    const readRes = await request(app)
      .get(`/api/v1/communications/messages/${msgIdOrgA}`)
      .set('Authorization', `Bearer ${tokenOrgB}`)
      .set('X-Organization-Id', orgB);

    expect(readRes.status).toBe(404);

    // 3. Tenant B attempts to cancel Tenant A's message -> 404 Not Found
    const cancelRes = await request(app)
      .post(`/api/v1/communications/messages/${msgIdOrgA}/cancel`)
      .set('Authorization', `Bearer ${tokenOrgB}`)
      .set('X-Organization-Id', orgB)
      .send({ reason: 'Malicious cancellation' });

    expect(cancelRes.status).toBe(404);
  });

  it('SEC-6: Webhook signature verification failure returns 400 Bad Request', async () => {
    const res = await request(app)
      .post('/api/v1/communications/webhooks/sms')
      .set('x-sms-signature', 'INVALID_SIGNATURE_HASH')
      .send({
        providerMessageId: 'mock-sms-nonexistent',
        status: 'delivered'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
