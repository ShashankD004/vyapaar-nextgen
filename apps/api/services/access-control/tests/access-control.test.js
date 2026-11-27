import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { createApp } from '../src/app.js';
import { sequelize } from '../src/config/database.js';
import { seedPermissionsAndRoles } from '../src/config/seed-fn.js';
import {
  Role,
  UserRoleAssignment,
  OutboxEvent
} from '../src/models/index.js';
import { authorizationEngine } from '../src/services/authorization.engine.js';
import { cacheService } from '../src/services/cache.service.js';
import { config } from '../src/config/env.js';

describe('Access Control Microservice — RBAC & Permissions Test Suite', () => {
  const app = createApp();

  const orgId1 = randomUUID();
  const orgId2 = randomUUID();

  const userOwner = {
    id: randomUUID(),
    email: 'owner@vyapaar.example.com'
  };

  const userAdmin = {
    id: randomUUID(),
    email: 'admin@vyapaar.example.com'
  };

  const userAccountant = {
    id: randomUUID(),
    email: 'accountant@vyapaar.example.com'
  };

  const userViewer = {
    id: randomUUID(),
    email: 'viewer@vyapaar.example.com'
  };

  const userNoRoles = {
    id: randomUUID(),
    email: 'noroles@vyapaar.example.com'
  };

  function createAuthToken(user) {
    return jwt.sign(
      { sub: user.id, email: user.email },
      config.jwt.secret,
      {
        algorithm: 'HS256',
        issuer: config.jwt.issuer,
        audience: config.jwt.audience,
        expiresIn: '1h'
      }
    );
  }

  const ownerToken = createAuthToken(userOwner);
  const _adminToken = createAuthToken(userAdmin);
  const accountantToken = createAuthToken(userAccountant);
  const viewerToken = createAuthToken(userViewer);
  const noRolesToken = createAuthToken(userNoRoles);

  let ownerRole;
  let adminRole;
  let accountantRole;
  let viewerRole;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
    await seedPermissionsAndRoles();

    ownerRole = await Role.findOne({ where: { role_key: 'business_owner' } });
    adminRole = await Role.findOne({ where: { role_key: 'admin' } });
    accountantRole = await Role.findOne({ where: { role_key: 'accountant' } });
    viewerRole = await Role.findOne({ where: { role_key: 'viewer' } });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  beforeEach(async () => {
    cacheService.clear();
    await UserRoleAssignment.destroy({ where: {} });
    await OutboxEvent.destroy({ where: {} });
    // Clean up any custom roles created during tests, keeping system roles
    await Role.destroy({ where: { is_system: false } });

    // Seed default assignment: userOwner is business_owner in orgId1
    await UserRoleAssignment.create({
      organization_id: orgId1,
      user_id: userOwner.id,
      role_id: ownerRole.id,
      status: 'active',
      assigned_by: userOwner.id
    });

    // Seed admin assignment: userAdmin is admin in orgId1
    await UserRoleAssignment.create({
      organization_id: orgId1,
      user_id: userAdmin.id,
      role_id: adminRole.id,
      status: 'active',
      assigned_by: userOwner.id
    });

    // Seed accountant assignment: userAccountant is accountant in orgId1
    await UserRoleAssignment.create({
      organization_id: orgId1,
      user_id: userAccountant.id,
      role_id: accountantRole.id,
      status: 'active',
      assigned_by: userAdmin.id
    });

    // Seed viewer assignment: userViewer is viewer in orgId1
    await UserRoleAssignment.create({
      organization_id: orgId1,
      user_id: userViewer.id,
      role_id: viewerRole.id,
      status: 'active',
      assigned_by: userAdmin.id
    });
  });

  // =========================================================================
  // 1. System Health & Permission Catalogue
  // =========================================================================
  describe('1. Health & Permission Catalogue', () => {
    it('GET /health returns 200 with service health metadata', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.service).toBe('access-control-service');
      expect(res.body.version).toBeDefined();
    });

    it('GET /api/v1/access-control/permissions rejects unauthenticated request with 401', async () => {
      const res = await request(app)
        .get('/api/v1/access-control/permissions')
        .set('X-Organization-Id', orgId1);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('GET /api/v1/access-control/permissions rejects missing organization context with 400', async () => {
      const res = await request(app)
        .get('/api/v1/access-control/permissions')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('BAD_REQUEST');
      expect(res.body.error.message).toContain('Organization context is required');
    });

    it('GET /api/v1/access-control/permissions rejects user without roles.read with 403', async () => {
      const res = await request(app)
        .get('/api/v1/access-control/permissions')
        .set('Authorization', `Bearer ${noRolesToken}`)
        .set('X-Organization-Id', orgId1);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });

    it('GET /api/v1/access-control/permissions returns all 30 granular permissions for authorized user', async () => {
      const res = await request(app)
        .get('/api/v1/access-control/permissions')
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(161);

      const keys = res.body.data.map((p) => p.permission_key);
      expect(keys).toContain('customers.create');
      expect(keys).toContain('invoices.issue');
      expect(keys).toContain('payments.reverse');
      expect(keys).toContain('reconciliation.approve');
      expect(keys).toContain('collections.cases.create');
      expect(keys).toContain('roles.manage');
      expect(keys).toContain('organization.settings.update');
    });
  });

  // =========================================================================
  // 2. Roles Management & System Role Safeguards
  // =========================================================================
  describe('2. Roles Management & Safeguards', () => {
    it('GET /api/v1/access-control/roles returns seeded system roles', async () => {
      const res = await request(app)
        .get('/api/v1/access-control/roles')
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(6);

      const roleKeys = res.body.data.map((r) => r.role_key);
      expect(roleKeys).toContain('business_owner');
      expect(roleKeys).toContain('admin');
      expect(roleKeys).toContain('finance_manager');
      expect(roleKeys).toContain('accountant');
      expect(roleKeys).toContain('collections_agent');
      expect(roleKeys).toContain('viewer');
    });

    it('GET /api/v1/access-control/roles/:roleId returns role detail with mapped permissions', async () => {
      const res = await request(app)
        .get(`/api/v1/access-control/roles/${ownerRole.id}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.role_key).toBe('business_owner');
      expect(res.body.data.is_system).toBe(true);
      expect(res.body.data.permissions.length).toBe(140);
    });

    it('PATCH /api/v1/access-control/roles/:id rejects modifying system roles with 403 Forbidden', async () => {
      const res = await request(app)
        .patch(`/api/v1/access-control/roles/${adminRole.id}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({ display_name: 'Hacked Admin' });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('cannot be modified');
    });

    it('PUT /api/v1/access-control/roles/:id/permissions rejects replacing system role permissions with 403', async () => {
      const res = await request(app)
        .put(`/api/v1/access-control/roles/${adminRole.id}/permissions`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({ permissions: ['invoices.read'] });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('cannot be modified');
    });

    it('DELETE /api/v1/access-control/roles/:id rejects archiving system roles with 403', async () => {
      const res = await request(app)
        .delete(`/api/v1/access-control/roles/${viewerRole.id}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('cannot be archived');
    });
  });

  // =========================================================================
  // 3. Custom Role Lifecycle & Validation
  // =========================================================================
  describe('3. Custom Role Lifecycle', () => {
    it('POST /api/v1/access-control/roles creates a custom tenant role with permissions', async () => {
      const res = await request(app)
        .post('/api/v1/access-control/roles')
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          name: 'Billing Auditor',
          description: 'Audits billing invoices and payment allocations',
          permissions: ['invoices.read', 'payments.read', 'reports.read']
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.display_name).toBe('Billing Auditor');
      expect(res.body.data.organization_id).toBe(orgId1);
      expect(res.body.data.is_system).toBe(false);
      expect(res.body.data.permissions.length).toBe(3);
    });

    it('POST /api/v1/access-control/roles rejects unknown permissions with 400 Bad Request', async () => {
      const res = await request(app)
        .post('/api/v1/access-control/roles')
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          name: 'Super Admin',
          permissions: ['root.access', 'database.drop']
        });

      expect([400, 422]).toContain(res.status);
      expect(res.body.success).toBe(false);
      expect(JSON.stringify(res.body.error)).toContain('permissions');
    });

    it('POST /api/v1/access-control/roles rejects duplicate role name in the same organization', async () => {
      await request(app)
        .post('/api/v1/access-control/roles')
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          name: 'Tax Specialist',
          permissions: ['reports.read', 'reports.export']
        });

      const res = await request(app)
        .post('/api/v1/access-control/roles')
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          name: 'Tax Specialist',
          permissions: ['invoices.read']
        });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('CONFLICT');
    });

    it('PATCH /api/v1/access-control/roles/:id updates custom role metadata', async () => {
      const createRes = await request(app)
        .post('/api/v1/access-control/roles')
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          name: 'Junior Clerk',
          description: 'Basic clerk',
          permissions: ['customers.read']
        });

      const roleId = createRes.body.data.id;

      const updateRes = await request(app)
        .patch(`/api/v1/access-control/roles/${roleId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          name: 'Senior Clerk',
          description: 'Advanced clerk duties'
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.display_name).toBe('Senior Clerk');
      expect(updateRes.body.data.description).toBe('Advanced clerk duties');
    });

    it('PUT /api/v1/access-control/roles/:id/permissions replaces custom role permissions atomically', async () => {
      const createRes = await request(app)
        .post('/api/v1/access-control/roles')
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          name: 'Operations Assistant',
          permissions: ['customers.read']
        });

      const roleId = createRes.body.data.id;

      const replaceRes = await request(app)
        .put(`/api/v1/access-control/roles/${roleId}/permissions`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          permissions: ['invoices.read', 'invoices.create', 'payments.read']
        });

      expect(replaceRes.status).toBe(200);
      expect(replaceRes.body.data.permissions.length).toBe(3);
      const permKeys = replaceRes.body.data.permissions.map((p) => p.permission_key);
      expect(permKeys).toContain('invoices.read');
      expect(permKeys).toContain('invoices.create');
      expect(permKeys).toContain('payments.read');
      expect(permKeys).not.toContain('customers.read');
    });

    it('DELETE /api/v1/access-control/roles/:id archives custom role', async () => {
      const createRes = await request(app)
        .post('/api/v1/access-control/roles')
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          name: 'Temporary Intern',
          permissions: ['reports.read']
        });

      const roleId = createRes.body.data.id;

      const deleteRes = await request(app)
        .delete(`/api/v1/access-control/roles/${roleId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1);

      expect(deleteRes.status).toBe(200);
      expect(deleteRes.body.data.status).toBe('archived');
    });
  });

  // =========================================================================
  // 4. Role Assignments, Escalation Prevention & Owner Invariant
  // =========================================================================
  describe('4. Role Assignments & Safeguards', () => {
    it('POST /api/v1/access-control/assignments assigns role to member', async () => {
      const targetUser = randomUUID();

      const res = await request(app)
        .post('/api/v1/access-control/assignments')
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          userId: targetUser,
          roleId: accountantRole.id
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user_id).toBe(targetUser);
      expect(res.body.data.role_id).toBe(accountantRole.id);
      expect(res.body.data.status).toBe('active');
    });

    it('POST /api/v1/access-control/assignments rejects duplicate active role assignment with 409 Conflict', async () => {
      const targetUser = randomUUID();

      await request(app)
        .post('/api/v1/access-control/assignments')
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          userId: targetUser,
          roleId: viewerRole.id
        });

      const duplicateRes = await request(app)
        .post('/api/v1/access-control/assignments')
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          userId: targetUser,
          roleId: viewerRole.id
        });

      expect(duplicateRes.status).toBe(409);
      expect(duplicateRes.body.success).toBe(false);
      expect(duplicateRes.body.error.code).toBe('CONFLICT');
    });

    it('DELETE /api/v1/access-control/assignments/:id revokes role assignment', async () => {
      const targetUser = randomUUID();

      const assignRes = await request(app)
        .post('/api/v1/access-control/assignments')
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          userId: targetUser,
          roleId: viewerRole.id
        });

      const assignmentId = assignRes.body.data.id;

      const revokeRes = await request(app)
        .delete(`/api/v1/access-control/assignments/${assignmentId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1);

      expect(revokeRes.status).toBe(200);
      expect(revokeRes.body.data.status).toBe('revoked');
    });

    it('CRITICAL INVARIANT: Rejects revoking the last remaining active Business Owner role with 403', async () => {
      // Find userOwner's assignment
      const ownerAssignment = await UserRoleAssignment.findOne({
        where: { organization_id: orgId1, user_id: userOwner.id, role_id: ownerRole.id }
      });

      const res = await request(app)
        .delete(`/api/v1/access-control/assignments/${ownerAssignment.id}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('FORBIDDEN');
      expect(res.body.error.message).toContain('Cannot revoke the last remaining active Business Owner role');
    });

    it('PRIVILEGE ESCALATION: Non-owner/non-manager cannot assign business_owner role', async () => {
      // userViewer tries to assign business_owner to userNoRoles
      const res = await request(app)
        .post('/api/v1/access-control/assignments')
        .set('Authorization', `Bearer ${viewerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          userId: userNoRoles.id,
          roleId: ownerRole.id
        });

      // viewer does not have roles.assign permission
      expect(res.status).toBe(403);
    });
  });

  // =========================================================================
  // 5. Authorization Engine & Effective Permissions
  // =========================================================================
  describe('5. Authorization Engine & Policy Enforcement', () => {
    it('getEffectivePermissions merges permissions across multiple active roles', async () => {
      const multiRoleUser = randomUUID();

      // Assign both accountant and collections_agent to multiRoleUser
      const collectionsRole = await Role.findOne({ where: { role_key: 'collections_agent' } });

      await UserRoleAssignment.create({
        organization_id: orgId1,
        user_id: multiRoleUser,
        role_id: accountantRole.id,
        status: 'active',
        assigned_by: userOwner.id
      });

      await UserRoleAssignment.create({
        organization_id: orgId1,
        user_id: multiRoleUser,
        role_id: collectionsRole.id,
        status: 'active',
        assigned_by: userOwner.id
      });

      const permissions = await authorizationEngine.getEffectivePermissions(multiRoleUser, orgId1);

      // From accountant
      expect(permissions.has('invoices.read')).toBe(true);
      expect(permissions.has('payments.record')).toBe(true);
      // From collections_agent
      expect(permissions.has('collections.read')).toBe(true);
      expect(permissions.has('collections.manage_promises')).toBe(true);
      // Not granted to either
      expect(permissions.has('roles.manage')).toBe(false);
    });

    it('hasPermission, hasAnyPermission, and hasAllPermissions evaluate accurately', async () => {
      const isOwnerAllowed = await authorizationEngine.hasPermission(userOwner.id, orgId1, 'roles.manage');
      expect(isOwnerAllowed).toBe(true);

      const isViewerAllowed = await authorizationEngine.hasPermission(userViewer.id, orgId1, 'roles.manage');
      expect(isViewerAllowed).toBe(false);

      const anyCheck = await authorizationEngine.hasAnyPermission(userAccountant.id, orgId1, [
        'roles.manage',
        'payments.record'
      ]);
      expect(anyCheck).toBe(true);

      const allCheckPass = await authorizationEngine.hasAllPermissions(userAccountant.id, orgId1, [
        'invoices.read',
        'payments.record'
      ]);
      expect(allCheckPass).toBe(true);

      const allCheckFail = await authorizationEngine.hasAllPermissions(userAccountant.id, orgId1, [
        'invoices.read',
        'roles.manage'
      ]);
      expect(allCheckFail).toBe(false);
    });

    it('authorizeResourceAccess permits resource owner even without broad permission when configured', async () => {
      const resourceOwnerId = userViewer.id;

      // viewer does not have broad invoices.update permission
      const broadCheck = await authorizationEngine.hasPermission(userViewer.id, orgId1, 'invoices.update');
      expect(broadCheck).toBe(false);

      // Contextual check with ownership bypass
      const allowed = await authorizationEngine.authorizeResourceAccess({
        userId: userViewer.id,
        organizationId: orgId1,
        requiredPermission: 'invoices.update',
        resourceOwnerId,
        allowOwnerBypass: true
      });

      expect(allowed).toBe(true);
    });

    it('GET /api/v1/access-control/me/permissions returns active user roles and permissions', async () => {
      const res = await request(app)
        .get('/api/v1/access-control/me/permissions')
        .set('Authorization', `Bearer ${accountantToken}`)
        .set('X-Organization-Id', orgId1);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.userId).toBe(userAccountant.id);
      expect(res.body.data.organizationId).toBe(orgId1);
      expect(res.body.data.roles).toContain('accountant');
      expect(res.body.data.permissions).toContain('payments.record');
      expect(res.body.data.permissions).not.toContain('roles.manage');
    });

    it('POST /api/v1/access-control/authorize dynamically evaluates single and multiple permissions', async () => {
      // Single permission check
      const res1 = await request(app)
        .post('/api/v1/access-control/authorize')
        .set('Authorization', `Bearer ${accountantToken}`)
        .set('X-Organization-Id', orgId1)
        .send({ permission: 'payments.record' });

      expect(res1.status).toBe(200);
      expect(res1.body.data.allowed).toBe(true);

      // Multiple permissions check (all)
      const res2 = await request(app)
        .post('/api/v1/access-control/authorize')
        .set('Authorization', `Bearer ${accountantToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          permissions: ['payments.record', 'roles.delete'],
          mode: 'all'
        });

      expect(res2.status).toBe(200);
      expect(res2.body.data.allowed).toBe(false);

      // Multiple permissions check (any)
      const res3 = await request(app)
        .post('/api/v1/access-control/authorize')
        .set('Authorization', `Bearer ${accountantToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          permissions: ['payments.record', 'roles.delete'],
          mode: 'any'
        });

      expect(res3.status).toBe(200);
      expect(res3.body.data.allowed).toBe(true);
    });
  });

  // =========================================================================
  // 6. Multi-Tenant Isolation
  // =========================================================================
  describe('6. Multi-Tenant Isolation', () => {
    it('Custom role created in Org 1 cannot be seen, edited, or deleted in Org 2', async () => {
      // Create role in Org 1
      const createRes = await request(app)
        .post('/api/v1/access-control/roles')
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          name: 'Org1 Specific Role',
          permissions: ['customers.read']
        });

      const roleId = createRes.body.data.id;

      // Assign userOwner as business owner in Org 2 as well
      await UserRoleAssignment.create({
        organization_id: orgId2,
        user_id: userOwner.id,
        role_id: ownerRole.id,
        status: 'active',
        assigned_by: userOwner.id
      });

      // Attempt to access role from Org 2
      const getRes = await request(app)
        .get(`/api/v1/access-control/roles/${roleId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId2);

      expect(getRes.status).toBe(404);

      // Attempt to delete role from Org 2
      const deleteRes = await request(app)
        .delete(`/api/v1/access-control/roles/${roleId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId2);

      expect(deleteRes.status).toBe(404);
    });

    it('Permissions granted in Org 1 do not authorize user in Org 2', async () => {
      // userAccountant has accountant permissions in Org 1
      const org1Perms = await authorizationEngine.getEffectivePermissions(userAccountant.id, orgId1);
      expect(org1Perms.has('payments.record')).toBe(true);

      // In Org 2, userAccountant has zero assignments
      const org2Perms = await authorizationEngine.getEffectivePermissions(userAccountant.id, orgId2);
      expect(org2Perms.size).toBe(0);
      expect(org2Perms.has('payments.record')).toBe(false);
    });
  });

  // =========================================================================
  // 7. Caching & Cache Invalidation
  // =========================================================================
  describe('7. Caching & Cache Invalidation', () => {
    it('Subsequent authorization checks hit cache and return consistent permissions', async () => {
      // Initial check (populates cache)
      const perms1 = await authorizationEngine.getEffectivePermissions(userAccountant.id, orgId1);
      expect(perms1.has('payments.record')).toBe(true);

      // Second check (retrieves from cache)
      const perms2 = await authorizationEngine.getEffectivePermissions(userAccountant.id, orgId1);
      expect(perms2.has('payments.record')).toBe(true);
      expect(Array.from(perms1)).toEqual(Array.from(perms2));
    });

    it('Revoking a role assignment immediately invalidates cache', async () => {
      const tempUser = randomUUID();

      // Assign role
      const assignRes = await request(app)
        .post('/api/v1/access-control/assignments')
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          userId: tempUser,
          roleId: accountantRole.id
        });

      const assignmentId = assignRes.body.data.id;

      // Verify permission exists and populate cache
      let perms = await authorizationEngine.getEffectivePermissions(tempUser, orgId1);
      expect(perms.has('payments.record')).toBe(true);

      // Revoke assignment via API
      await request(app)
        .delete(`/api/v1/access-control/assignments/${assignmentId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1);

      // Verify cached permission is invalidated and removed
      perms = await authorizationEngine.getEffectivePermissions(tempUser, orgId1);
      expect(perms.has('payments.record')).toBe(false);
      expect(perms.size).toBe(0);
    });
  });

  // =========================================================================
  // 7. Module 15 Hardening — Effective Access, Bulk Roles, Super Admin & Resource Checks
  // =========================================================================
  describe('7. Module 15 Hardening — Effective Access, Bulk Roles, Super Admin & Resource Checks', () => {
    it('GET /api/v1/access-control/me/effective-access returns complete breakdown', async () => {
      const res = await request(app)
        .get('/api/v1/access-control/me/effective-access')
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.organizationId).toBe(orgId1);
      expect(res.body.data.userId).toBe(userOwner.id);
      expect(res.body.data.isOwner).toBe(true);
      expect(res.body.data.permissionCount).toBe(140);
      expect(Array.isArray(res.body.data.roles)).toBe(true);
      expect(res.body.data.systemRoles).toContain('business_owner');
    });

    it('GET /api/v1/access-control/users/:userId/roles returns assigned roles for target user', async () => {
      const res = await request(app)
        .get(`/api/v1/access-control/users/${userAccountant.id}/roles`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.some((a) => a.role?.role_key === 'accountant')).toBe(true);
    });

    it('PUT /api/v1/access-control/users/:userId/roles synchronizes roles and rejects unauthorized escalation', async () => {
      // 1. Owner synchronizes roles for member Kavya Hegde
      const kavyaUserId = randomUUID();
      const syncRes = await request(app)
        .put(`/api/v1/access-control/users/${kavyaUserId}/roles`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          roleIds: [accountantRole.id, viewerRole.id]
        });

      expect(syncRes.status).toBe(200);
      expect(syncRes.body.success).toBe(true);
      expect(syncRes.body.data.length).toBe(2);

      // Verify permissions via authorization engine
      const perms = await authorizationEngine.getEffectivePermissions(kavyaUserId, orgId1);
      expect(perms.has('payments.record')).toBe(true);
      expect(perms.has('invoices.create')).toBe(true);

      // 2. Non-owner (Accountant) attempts to escalate privileges by granting Business Owner
      const escalateRes = await request(app)
        .put(`/api/v1/access-control/users/${kavyaUserId}/roles`)
        .set('Authorization', `Bearer ${accountantToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          roleIds: [ownerRole.id]
        });

      expect(escalateRes.status).toBe(403);
      expect(escalateRes.body.success).toBe(false);
    });

    it('PUT /api/v1/access-control/users/:userId/roles enforces last active owner invariant', async () => {
      // Attempting to remove the only Business Owner in orgId1
      const res = await request(app)
        .put(`/api/v1/access-control/users/${userOwner.id}/roles`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          roleIds: [accountantRole.id] // demoting owner
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('last remaining active Business Owner');
    });

    it('GET /api/v1/access-control/assignments/members returns active organization roster', async () => {
      const res = await request(app)
        .get('/api/v1/access-control/assignments/members')
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data.some((m) => m.userId === userOwner.id)).toBe(true);
    });

    it('POST /api/v1/access-control/roles/:roleId/permissions replaces custom role permissions', async () => {
      // Create custom role
      const createRes = await request(app)
        .post('/api/v1/access-control/roles')
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          displayName: 'Demo Kannada Compliance Lead',
          description: 'Custom compliance role for Karnataka operations',
          permissions: ['audit.read', 'customers.read']
        });

      expect(createRes.status).toBe(201);
      const customRoleId = createRes.body.data.id;

      // Update permissions via POST alias
      const postPermsRes = await request(app)
        .post(`/api/v1/access-control/roles/${customRoleId}/permissions`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1)
        .send({
          permissions: ['audit.read', 'audit.verify', 'customers.read']
        });

      expect(postPermsRes.status).toBe(200);
      expect(postPermsRes.body.success).toBe(true);
      expect(postPermsRes.body.data.permissions.length).toBe(3);
    });

    it('Super Admin role has platform governance but is bounded from tenant ledger mutations', async () => {
      const superAdminRole = await Role.findOne({ where: { role_key: 'super_admin' } });
      expect(superAdminRole).not.toBeNull();
      expect(superAdminRole.is_system).toBe(true);

      const roleDetail = await request(app)
        .get(`/api/v1/access-control/roles/${superAdminRole.id}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .set('X-Organization-Id', orgId1);

      expect(roleDetail.status).toBe(200);
      const permKeys = roleDetail.body.data.permissions.map((p) => p.permission_key);
      expect(permKeys).toContain('platform.manage');
      expect(permKeys).toContain('audit.read');
      // Bound from direct financial mutations
      expect(permKeys).not.toContain('invoices.issue');
      expect(permKeys).not.toContain('payments.reverse');
    });

    it('authorizationEngine.hasResourceAccess validates tenant boundary, record status, and permissions', async () => {
      const mockInvoiceGood = {
        id: randomUUID(),
        organization_id: orgId1,
        status: 'draft'
      };
      const mockInvoiceCrossTenant = {
        id: randomUUID(),
        organization_id: orgId2,
        status: 'draft'
      };

      // In orgId1, owner has access
      const canAccessGood = await authorizationEngine.hasResourceAccess(
        userOwner.id,
        orgId1,
        mockInvoiceGood,
        { permission: 'invoices.create', allowedStatuses: ['draft', 'active'] }
      );
      expect(canAccessGood).toBe(true);

      // Cross-tenant resource must be rejected
      const canAccessCross = await authorizationEngine.hasResourceAccess(
        userOwner.id,
        orgId1,
        mockInvoiceCrossTenant,
        { permission: 'invoices.create' }
      );
      expect(canAccessCross).toBe(false);

      // Wrong status must be rejected
      const canAccessWrongStatus = await authorizationEngine.hasResourceAccess(
        userOwner.id,
        orgId1,
        mockInvoiceGood,
        { allowedStatuses: ['issued'] }
      );
      expect(canAccessWrongStatus).toBe(false);
    });

    it('Permission normalization seamlessly maps colon and dot format', async () => {
      // Invoices.issue with colon
      const hasColon = await authorizationEngine.hasPermission(
        userOwner.id,
        orgId1,
        'invoices:issue'
      );
      expect(hasColon).toBe(true);

      // Normal dot
      const hasDot = await authorizationEngine.hasPermission(
        userOwner.id,
        orgId1,
        'invoices.issue'
      );
      expect(hasDot).toBe(true);
    });
  });
});
