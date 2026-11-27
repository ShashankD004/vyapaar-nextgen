import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { sequelize, OutboxEvent, PlatformBreakGlassRequest } from '../src/models/index.js';
import {
  setOrganizationAdapterForTest,
  setSubscriptionAdapterForTest,
  setHealthFetcherForTest
} from '../src/services/platform-admin.service.js';

const app = createApp();
const ORG_NAMMA = randomUUID();
const ADMIN_SAHANA = randomUUID(); // PLATFORM_SUPER_ADMIN (Sahana Murthy)
const ADMIN_RAGHAV = randomUUID(); // PLATFORM_SUPPORT (Raghavendra Gowda)
const ADMIN_KAVYA = randomUUID();  // PLATFORM_SECURITY_ADMIN (Kavya Hegde)
const TENANT_OWNER = randomUUID(); // Tenant business_owner (Aditya Nayak)

function signPlatformToken(userId, platformRoles = [], tenantRoles = [], permissions = []) {
  return jwt.sign({ sub: userId, platformRoles, roles: tenantRoles, permissions }, env.jwtAccessSecret, {
    issuer: env.jwtIssuer,
    audience: env.jwtAudience,
    expiresIn: '1h'
  });
}

describe('Module 23 — Platform Admin Microservice Security, Governance & Operations Tests', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  beforeEach(() => {
    setOrganizationAdapterForTest(async ({ action, organizationId }) => {
      if (action === 'list') {
        return [{ id: ORG_NAMMA, name: 'Namma Industrial Supplies', status: 'ACTIVE' }];
      }
      return { id: organizationId, status: action === 'suspend' ? 'SUSPENDED' : 'ACTIVE' };
    });
    setSubscriptionAdapterForTest(async () => [
      { planCode: 'starter', name: 'Starter', basePrice: '1999.00' },
      { planCode: 'professional', name: 'Professional', basePrice: '9999.00' }
    ]);
    setHealthFetcherForTest(async (target) => ({
      name: target.name,
      status: target.name === 'gateway' ? 'HEALTHY' : 'UNKNOWN',
      latencyMs: target.name === 'gateway' ? 4 : null,
      checkedAt: new Date().toISOString()
    }));
  });

  it('PA1 (Security Boundary): blocks tenant business_owner, enforces least privilege across platform roles, and masks secret config', async () => {
    const tenantOwnerToken = signPlatformToken(TENANT_OWNER, [], ['business_owner'], ['*']);
    const readOnlyToken = signPlatformToken(ADMIN_RAGHAV, ['PLATFORM_READ_ONLY']);
    const billingToken = signPlatformToken(ADMIN_RAGHAV, ['PLATFORM_BILLING_ADMIN']);
    const superAdminToken = signPlatformToken(ADMIN_SAHANA, ['PLATFORM_SUPER_ADMIN']);

    // 1. Tenant Business Owner CANNOT access platform administration
    const tenantAttempt = await request(app)
      .get('/api/v1/platform-admin/organizations')
      .set('Authorization', `Bearer ${tenantOwnerToken}`);
    expect(tenantAttempt.status).toBe(403);
    expect(tenantAttempt.body.error.code).toBe('PLATFORM_ACCESS_REQUIRED');

    // 2. Read-Only Admin cannot suspend organizations or mutate feature flags
    const readOnlySuspend = await request(app)
      .post(`/api/v1/platform-admin/organizations/${ORG_NAMMA}/suspend`)
      .set('Authorization', `Bearer ${readOnlyToken}`)
      .send({ reason: 'Unauthorized attempt' });
    expect(readOnlySuspend.status).toBe(403);

    // 3. Billing Admin cannot access security incidents
    const billingSecurity = await request(app)
      .get('/api/v1/platform-admin/security/incidents')
      .set('Authorization', `Bearer ${billingToken}`);
    expect(billingSecurity.status).toBe(403);

    // 4. Secret configuration values are masked on read
    await request(app)
      .patch('/api/v1/platform-admin/configuration/smtp.relay.secret')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ value: 'super-secret-api-key-2026', isSecret: true, category: 'security' });

    const cfgList = await request(app)
      .get('/api/v1/platform-admin/configuration')
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(cfgList.status).toBe(200);
    const secretItem = cfgList.body.data.find((c) => c.configKey === 'smtp.relay.secret');
    expect(secretItem.value).toBe('********');
  });

  it('PA2: suspends & reactivates organization with mandatory reason and logs audit outbox events', async () => {
    const superAdminToken = signPlatformToken(ADMIN_SAHANA, ['PLATFORM_SUPER_ADMIN']);

    // Reject suspension without reason
    const noReason = await request(app)
      .post(`/api/v1/platform-admin/organizations/${ORG_NAMMA}/suspend`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ reason: '' });
    expect(noReason.status).toBe(400);

    const suspendRes = await request(app)
      .post(`/api/v1/platform-admin/organizations/${ORG_NAMMA}/suspend`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ reason: 'Compliance verification hold for Namma Industrial Supplies' });
    expect(suspendRes.status).toBe(200);
    expect(suspendRes.body.data.newStatus).toBe('SUSPENDED');

    const reactivateRes = await request(app)
      .post(`/api/v1/platform-admin/organizations/${ORG_NAMMA}/reactivate`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ reason: 'KYC documents verified by Sahana Murthy' });
    expect(reactivateRes.status).toBe(200);
    expect(reactivateRes.body.data.newStatus).toBe('ACTIVE');

    const outboxCount = await OutboxEvent.count();
    expect(outboxCount).toBeGreaterThanOrEqual(2);
  });

  it('PA3: manages versioned feature flags with deterministic rollout and rollback, plus service health monitoring', async () => {
    const adminToken = signPlatformToken(ADMIN_SAHANA, ['PLATFORM_ADMIN']);

    const flagCreate = await request(app)
      .post('/api/v1/platform-admin/feature-flags')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        flagKey: 'cash_recovery_copilot',
        name: 'Cash Recovery Copilot',
        isEnabled: true,
        rolloutPercent: 100
      });
    expect(flagCreate.status).toBe(201);
    const flagId = flagCreate.body.data.id;

    // Update to disabled v2, then rollback to v1
    await request(app)
      .post('/api/v1/platform-admin/feature-flags')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ flagKey: 'cash_recovery_copilot', name: 'Cash Recovery Copilot', isEnabled: false, rolloutPercent: 0 });

    const rbRes = await request(app)
      .post(`/api/v1/platform-admin/feature-flags/${flagId}/rollback`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ version: 1 });
    expect(rbRes.status).toBe(200);
    expect(rbRes.body.data.isEnabled).toBe(true);
    expect(rbRes.body.data.version).toBe(3);

    // Operations service health check reports actual UNKNOWN/HEALTHY without fabricating
    const healthRes = await request(app)
      .get('/api/v1/platform-admin/operations/services')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(healthRes.status).toBe(200);
    const gw = healthRes.body.data.find((s) => s.name === 'gateway');
    expect(gw.status).toBe('HEALTHY');
  });

  it('PA4: enforces break-glass dual control, scope bounds, expiry rejection, and support/security workflows', async () => {
    const supportToken = signPlatformToken(ADMIN_RAGHAV, ['PLATFORM_SUPPORT']);
    const securityToken = signPlatformToken(ADMIN_KAVYA, ['PLATFORM_SECURITY_ADMIN']);

    // 1. Support requests break-glass access
    const reqRes = await request(app)
      .post('/api/v1/platform-admin/break-glass/requests')
      .set('Authorization', `Bearer ${supportToken}`)
      .send({
        targetOrganizationId: ORG_NAMMA,
        reason: 'Investigate Cauvery Components invoice sync ticket SUP-101',
        scope: 'read:invoice_metadata',
        expiresInMinutes: 30
      });
    expect(reqRes.status).toBe(201);
    const reqId = reqRes.body.data.id;

    // Unapproved verification fails
    const unapproved = await request(app)
      .post(`/api/v1/platform-admin/break-glass/requests/${reqId}/verify`)
      .set('Authorization', `Bearer ${supportToken}`)
      .send({ scope: 'read:invoice_metadata' });
    expect(unapproved.status).toBe(403);

    // Security Admin (different user) approves
    const approveRes = await request(app)
      .post(`/api/v1/platform-admin/break-glass/requests/${reqId}/approve`)
      .set('Authorization', `Bearer ${securityToken}`);
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.status).toBe('APPROVED');

    // Exceeding scope fails
    const badScope = await request(app)
      .post(`/api/v1/platform-admin/break-glass/requests/${reqId}/verify`)
      .set('Authorization', `Bearer ${supportToken}`)
      .send({ scope: 'write:payments' });
    expect(badScope.status).toBe(403);
    expect(badScope.body.error.code).toBe('SCOPE_EXCEEDED');

    // Expired break-glass rejected
    await PlatformBreakGlassRequest.update(
      { expiresAt: new Date(Date.now() - 60000) },
      { where: { id: reqId } }
    );
    const expiredCheck = await request(app)
      .post(`/api/v1/platform-admin/break-glass/requests/${reqId}/verify`)
      .set('Authorization', `Bearer ${supportToken}`)
      .send({ scope: 'read:invoice_metadata' });
    expect(expiredCheck.status).toBe(403);
    expect(expiredCheck.body.error.code).toBe('BREAK_GLASS_EXPIRED');

    // Support case creation
    const supRes = await request(app)
      .post('/api/v1/platform-admin/support-cases')
      .set('Authorization', `Bearer ${supportToken}`)
      .send({
        organizationId: ORG_NAMMA,
        category: 'SUBSCRIPTION',
        priority: 'HIGH',
        subject: 'Bengaluru Tech Components plan upgrade inquiry',
        description: 'Requested assistance from Meghana Bhat.'
      });
    expect(supRes.status).toBe(201);
  });
});
