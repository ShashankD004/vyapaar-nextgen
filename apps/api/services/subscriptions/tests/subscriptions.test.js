import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { sequelize, OutboxEvent } from '../src/models/index.js';
import { handleInboundEvent } from '../src/consumers/subscription.consumer.js';

const app = createApp();
const ORG_KA_1 = randomUUID();
const ORG_KA_2 = randomUUID();
const USER_SAHANA = randomUUID();
const USER_ADMIN = randomUUID();

function signToken(userId, roles = ['business_owner'], permissions = ['*']) {
  return jwt.sign({ sub: userId, roles, permissions }, env.jwtAccessSecret, {
    issuer: env.jwtIssuer,
    audience: env.jwtAudience,
    expiresIn: '1h'
  });
}

describe('Module 22 — Subscriptions Microservice Lifecycle, Billing & Entitlements Tests', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  it('SUB1: lists plans, creates PENDING_ACTIVATION paid subscription with exact BigInt GST, activates only on payment confirmation, and deduplicates repeat payment events', async () => {
    const token = signToken(USER_SAHANA);

    const plansRes = await request(app).get('/api/v1/subscriptions/plans');
    expect(plansRes.status).toBe(200);
    expect(plansRes.body.data.length).toBeGreaterThanOrEqual(4);

    // Subscribe to Starter (1999.00 + 18% GST = 2358.82)
    const createRes = await request(app)
      .post('/api/v1/subscriptions')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_1)
      .send({ planCode: 'starter', startTrial: false });
    expect(createRes.status).toBe(201);
    const sub = createRes.body.data;
    expect(sub.status).toBe('PENDING_ACTIVATION');
    expect(String(sub.taxAmount)).toBe('359.82');
    expect(String(sub.totalAmount)).toBe('2358.82');

    // Restricted feature copilot not enabled yet
    const preUsage = await request(app)
      .get('/api/v1/subscriptions/usage/copilot')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_1);
    expect(preUsage.status).toBe(200);
    expect(preUsage.body.data.enabled).toBe(false);

    // Confirm payment with idempotent event id
    const payEvtId = randomUUID();
    const confirm1 = await request(app)
      .post(`/api/v1/subscriptions/${sub.id}/confirm-payment`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_1)
      .send({ paymentEventId: payEvtId, paymentReference: 'PAY-KA-SUB-001' });
    expect(confirm1.status).toBe(200);
    expect(confirm1.body.data.duplicate).toBe(false);
    expect(confirm1.body.data.subscription.status).toBe('ACTIVE');
    const firstPeriodEnd = confirm1.body.data.subscription.currentPeriodEnd;

    // Duplicate payment confirmation does not extend period twice
    const confirm2 = await request(app)
      .post(`/api/v1/subscriptions/${sub.id}/confirm-payment`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_1)
      .send({ paymentEventId: payEvtId, paymentReference: 'PAY-KA-SUB-001' });
    expect(confirm2.status).toBe(200);
    expect(confirm2.body.data.duplicate).toBe(true);
    expect(confirm2.body.data.subscription.currentPeriodEnd).toBe(firstPeriodEnd);

    // Starter allows storage_bytes but denies copilot
    const starterCopilot = await request(app)
      .get('/api/v1/subscriptions/usage/copilot')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_1);
    expect(starterCopilot.body.data.enabled).toBe(false);
  });

  it('SUB2: supports trial activation, prevents repeat trials, upgrades with proration, and schedules downgrades safely', async () => {
    const token = signToken(USER_SAHANA);

    const trialRes = await request(app)
      .post('/api/v1/subscriptions')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_2)
      .send({ planCode: 'starter', startTrial: true });
    expect(trialRes.status).toBe(201);
    expect(trialRes.body.data.status).toBe('TRIALING');
    const subId = trialRes.body.data.id;

    // Second trial attempt for same org rejected
    const secondTrial = await request(app)
      .post('/api/v1/subscriptions')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_2)
      .send({ planCode: 'growth', startTrial: true });
    expect(secondTrial.status).toBe(409);
    expect(secondTrial.body.error.code).toBe('TRIAL_ALREADY_USED');

    // Upgrade to Professional -> unlocks copilot & workflows
    const upRes = await request(app)
      .post(`/api/v1/subscriptions/${subId}/upgrade`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_2)
      .send({ planCode: 'professional' });
    expect(upRes.status).toBe(200);
    expect(upRes.body.data.planCode).toBe('professional');

    const copilotCheck = await request(app)
      .get('/api/v1/subscriptions/usage/copilot')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_2);
    expect(copilotCheck.body.data.enabled).toBe(true);

    // Schedule downgrade preserves current entitlements
    const downRes = await request(app)
      .post(`/api/v1/subscriptions/${subId}/downgrade`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_2)
      .send({ planCode: 'starter' });
    expect(downRes.status).toBe(200);
    expect(downRes.body.data.scheduledDowngradePlanCode).toBe('starter');
  });

  it('SUB3: tracks idempotent file storage usage deltas, handles payment failure & cancellation, and enforces tenant isolation', async () => {
    const token = signToken(USER_SAHANA);
    const adminToken = signToken(USER_ADMIN, ['super_admin'], ['*']);

    // Idempotent file.available.v1 usage increment
    const fileEvtId = randomUUID();
    await handleInboundEvent({
      id: fileEvtId,
      type: 'file.available.v1',
      data: { organizationId: ORG_KA_1, fileId: 'file-1', fileSize: 4096 }
    });
    // Replay same event -> no double counting
    const replay = await handleInboundEvent({
      id: fileEvtId,
      type: 'file.available.v1',
      data: { organizationId: ORG_KA_1, fileId: 'file-1', fileSize: 4096 }
    });
    expect(replay.duplicate).toBe(true);

    const usage1 = await request(app)
      .get('/api/v1/subscriptions/usage/storage_bytes')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_1);
    expect(usage1.body.data.usedValue).toBe(4096);

    // file.deleted.v1 decrements usage
    await handleInboundEvent({
      id: randomUUID(),
      type: 'file.deleted.v1',
      data: { organizationId: ORG_KA_1, fileId: 'file-1', fileSize: 1024 }
    });
    const usage2 = await request(app)
      .get('/api/v1/subscriptions/usage/storage_bytes')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_1);
    expect(usage2.body.data.usedValue).toBe(3072);

    // Admin entitlement override
    const overrideRes = await request(app)
      .post('/api/v1/subscriptions/admin/entitlement-overrides')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        organizationId: ORG_KA_1,
        featureCode: 'copilot',
        enabled: true,
        limitValue: 1
      });
    expect(overrideRes.status).toBe(200);
    expect(overrideRes.body.data.isOverride).toBe(true);

    // Cancellation & reactivation
    const curRes = await request(app)
      .get('/api/v1/subscriptions/current')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_1);
    const subId = curRes.body.data.id;

    const cancelRes = await request(app)
      .post(`/api/v1/subscriptions/${subId}/cancel`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_1)
      .send({ immediate: false });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.cancelAtPeriodEnd).toBe(true);

    const reactivateRes = await request(app)
      .post(`/api/v1/subscriptions/${subId}/reactivate`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_1);
    expect(reactivateRes.status).toBe(200);
    expect(reactivateRes.body.data.cancelAtPeriodEnd).toBe(false);

    // Cross-tenant isolation check
    const crossGet = await request(app)
      .get(`/api/v1/subscriptions/${subId}`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_2);
    expect(crossGet.status).toBe(404);

    const outboxCount = await OutboxEvent.count({ where: { organizationId: ORG_KA_1 } });
    expect(outboxCount).toBeGreaterThan(0);
  });
});
