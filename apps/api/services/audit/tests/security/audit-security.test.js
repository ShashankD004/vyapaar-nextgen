import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { createApp } from '../../src/app.js';
import { config } from '../../src/config/env.js';
import { runMigrations } from '../../src/config/migrate.js';
import { AuditService } from '../../src/services/audit.service.js';
import { TenantStatusService } from '../../src/services/tenant-status.service.js';

describe('Audit Microservice — Security & Multi-Tenancy Tests', () => {
  let app;
  const orgId1 = crypto.randomUUID();
  const orgId2 = crypto.randomUUID();

  function generateToken({ userId, orgId, role = 'member', permissions = [] }) {
    return jwt.sign(
      {
        id: userId,
        organizationId: orgId,
        role,
        permissions,
        name: 'Kavya Hegde'
      },
      config.jwt.accessSecret,
      { expiresIn: '1h' }
    );
  }

  beforeAll(async () => {
    await runMigrations();
    app = createApp();
  });

  describe('SEC-1: Authentication Enforcement', () => {
    it('returns 401 Unauthorized when Authorization header is missing', async () => {
      const res = await request(app)
        .get('/api/v1/audit/events')
        .set('x-organization-id', orgId1);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when Bearer token is invalid or corrupted', async () => {
      const res = await request(app)
        .get('/api/v1/audit/events')
        .set('Authorization', 'Bearer invalid-corrupted-jwt-token')
        .set('x-organization-id', orgId1);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('SEC-2: Organization Context Enforcement', () => {
    it('returns 400 Bad Request when X-Organization-Id header is missing and not in token', async () => {
      const token = jwt.sign(
        { id: 'usr-kavya-101', role: 'member', permissions: ['audit.read'] },
        config.jwt.accessSecret
      );

      const res = await request(app)
        .get('/api/v1/audit/events')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('Missing X-Organization-Id');
    });
  });

  describe('SEC-3: Granular RBAC Permissions', () => {
    it('returns 403 Forbidden when token lacks audit.read permission for query', async () => {
      const token = generateToken({
        userId: 'usr-kavya-101',
        orgId: orgId1,
        permissions: ['invoices.read'] // Missing audit.read
      });

      const res = await request(app)
        .get('/api/v1/audit/events')
        .set('Authorization', `Bearer ${token}`)
        .set('x-organization-id', orgId1);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('audit.read');
    });

    it('returns 403 Forbidden when token lacks audit.verify permission for integrity check', async () => {
      const token = generateToken({
        userId: 'usr-kavya-101',
        orgId: orgId1,
        permissions: ['audit.read'] // Has read, lacks verify
      });

      const res = await request(app)
        .post('/api/v1/audit/integrity/verify')
        .set('Authorization', `Bearer ${token}`)
        .set('x-organization-id', orgId1)
        .send({});

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('audit.verify');
    });

    it('returns 403 Forbidden when token lacks audit.export permission for export', async () => {
      const token = generateToken({
        userId: 'usr-kavya-101',
        orgId: orgId1,
        permissions: ['audit.read'] // Has read, lacks export
      });

      const res = await request(app)
        .post('/api/v1/audit/export')
        .set('Authorization', `Bearer ${token}`)
        .set('x-organization-id', orgId1)
        .send({ format: 'csv' });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('audit.export');
    });
  });

  describe('SEC-4: Tenant Suspension Enforcement', () => {
    it('returns 403 Forbidden when organization is suspended', async () => {
      const suspendedOrgId = crypto.randomUUID();
      await TenantStatusService.setSuspended(suspendedOrgId, true);

      const token = generateToken({
        userId: 'usr-kavya-101',
        orgId: suspendedOrgId,
        permissions: ['audit.read']
      });

      const res = await request(app)
        .get('/api/v1/audit/events')
        .set('Authorization', `Bearer ${token}`)
        .set('x-organization-id', suspendedOrgId);

      expect(res.status).toBe(403);
      expect(res.body.error.message).toContain('Organization is suspended');

      // Cleanup
      await TenantStatusService.setSuspended(suspendedOrgId, false);
    });
  });

  describe('SEC-5: Strict Multi-Tenant Isolation', () => {
    it('prevents Tenant B from viewing or accessing Tenant A audit records', async () => {
      // Seed an event for Tenant A (Demo Cauvery Components)
      const eventA = await AuditService.recordEvent({
        organization_id: orgId1,
        actor_id: 'usr-kavya-101',
        actor_display_name: 'Kavya Hegde',
        action: 'invoice.issued',
        category: 'billing',
        resource_type: 'invoice',
        resource_id: 'inv-cauvery-9001',
        reason: 'Authorized issuance'
      });

      // Tenant B (Demo Sahyadri Engineering) token
      const tokenB = generateToken({
        userId: 'usr-raghavendra-201',
        orgId: orgId2,
        permissions: ['audit.read', 'audit.verify', 'audit.export']
      });

      // Query list as Tenant B
      const listRes = await request(app)
        .get('/api/v1/audit/events')
        .set('Authorization', `Bearer ${tokenB}`)
        .set('x-organization-id', orgId2);

      expect(listRes.status).toBe(200);
      const foundInB = listRes.body.data.some((e) => e.id === eventA.id);
      expect(foundInB).toBe(false);

      // Attempt to access Tenant A event by ID as Tenant B
      const getRes = await request(app)
        .get(`/api/v1/audit/events/${eventA.id}`)
        .set('Authorization', `Bearer ${tokenB}`)
        .set('x-organization-id', orgId2);

      expect(getRes.status).toBe(404);
    });
  });

  describe('SEC-6: Export Self-Auditing', () => {
    it('creates an audit event when audit export endpoint is executed', async () => {
      const exportOrgId = crypto.randomUUID();
      // Seed one event
      await AuditService.recordEvent({
        organization_id: exportOrgId,
        actor_id: 'usr-nandini-301',
        actor_display_name: 'Nandini Shetty',
        action: 'payment.allocated',
        category: 'payments',
        resource_type: 'payment',
        resource_id: 'pay-sahana-101'
      });

      const token = generateToken({
        userId: 'usr-nandini-301',
        orgId: exportOrgId,
        permissions: ['audit.read', 'audit.export']
      });

      const exportRes = await request(app)
        .post('/api/v1/audit/export')
        .set('Authorization', `Bearer ${token}`)
        .set('x-organization-id', exportOrgId)
        .send({ format: 'csv' });

      expect(exportRes.status).toBe(200);
      expect(exportRes.header['content-type']).toContain('text/csv');

      // Verify that audit.export event was recorded
      const queryRes = await AuditService.queryEvents(exportOrgId, { action: 'audit.export' });
      expect(queryRes.events.length).toBeGreaterThanOrEqual(1);
      expect(queryRes.events[0].category).toBe('security');
    });
  });
});
