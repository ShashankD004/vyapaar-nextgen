import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { createApp } from '../../src/app.js';
import { config } from '../../src/config/env.js';
import { runMigrations } from '../../src/config/migrate.js';
import { NotificationsService } from '../../src/services/notifications.service.js';
import { TenantStatusService } from '../../src/services/tenant-status.service.js';

describe('Notifications Microservice — Security & Multi-Tenancy Tests', () => {
  let app;
  const orgId1 = crypto.randomUUID();
  const orgId2 = crypto.randomUUID();

  function generateToken({ userId, orgId, permissions = [] }) {
    return jwt.sign(
      {
        id: userId,
        organizationId: orgId,
        role: 'member',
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
        .get('/api/v1/notifications')
        .set('x-organization-id', orgId1);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when Bearer token is corrupted', async () => {
      const res = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', 'Bearer corrupted.token')
        .set('x-organization-id', orgId1);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('SEC-2: Organization Context Enforcement', () => {
    it('returns 400 Bad Request when X-Organization-Id header is missing', async () => {
      const token = jwt.sign(
        { id: 'usr-kavya-101', permissions: ['notifications.read'] },
        config.jwt.accessSecret
      );

      const res = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('Missing X-Organization-Id');
    });
  });

  describe('SEC-3: Granular Permissions', () => {
    it('returns 403 Forbidden when token lacks notifications.read permission', async () => {
      const token = generateToken({
        userId: 'usr-kavya-101',
        orgId: orgId1,
        permissions: ['invoices.read']
      });

      const res = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', `Bearer ${token}`)
        .set('x-organization-id', orgId1);

      expect(res.status).toBe(403);
      expect(res.body.error.message).toContain('notifications.read');
    });

    it('returns 403 Forbidden when token lacks notifications.manage for mark read', async () => {
      const token = generateToken({
        userId: 'usr-kavya-101',
        orgId: orgId1,
        permissions: ['notifications.read'] // lacks notifications.manage
      });

      const res = await request(app)
        .post('/api/v1/notifications/mark-all-read')
        .set('Authorization', `Bearer ${token}`)
        .set('x-organization-id', orgId1);

      expect(res.status).toBe(403);
      expect(res.body.error.message).toContain('notifications.manage');
    });
  });

  describe('SEC-4: Tenant Suspension Enforcement', () => {
    it('returns 403 Forbidden when organization is suspended', async () => {
      const suspendedOrg = crypto.randomUUID();
      await TenantStatusService.setSuspended(suspendedOrg, true);

      const token = generateToken({
        userId: 'usr-kavya-101',
        orgId: suspendedOrg,
        permissions: ['notifications.read']
      });

      const res = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', `Bearer ${token}`)
        .set('x-organization-id', suspendedOrg);

      expect(res.status).toBe(403);
      expect(res.body.error.message).toContain('Organization is suspended');

      await TenantStatusService.setSuspended(suspendedOrg, false);
    });
  });

  describe('SEC-5: Strict Multi-Tenant & User Isolation', () => {
    it('ensures User A cannot view or manipulate User B notifications in another tenant', async () => {
      // Create notification for User A in Tenant 1 (Demo Cauvery Components)
      const notifA = await NotificationsService.createNotification({
        organization_id: orgId1,
        recipient_id: 'usr-kavya-101',
        category: 'billing',
        title: 'Private Alert A',
        body: 'Confidential invoice billing details'
      });

      // User B in Tenant 2 (Demo Sahyadri Engineering)
      const tokenB = generateToken({
        userId: 'usr-raghavendra-201',
        orgId: orgId2,
        permissions: ['notifications.read', 'notifications.manage']
      });

      // Query list as User B
      const listRes = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', `Bearer ${tokenB}`)
        .set('x-organization-id', orgId2);

      expect(listRes.status).toBe(200);
      expect(listRes.body.data.some((n) => n.id === notifA.id)).toBe(false);

      // Attempt to access by ID
      const getRes = await request(app)
        .get(`/api/v1/notifications/${notifA.id}`)
        .set('Authorization', `Bearer ${tokenB}`)
        .set('x-organization-id', orgId2);

      expect(getRes.status).toBe(404);
    });
  });
});
