import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { createApp } from '../src/app.js';
import { sequelize } from '../src/config/database.js';
import {
  Organization,
  OrganizationMember,
  OrganizationInvitation,
  OrganizationSettings,
  OutboxEvent
} from '../src/models/index.js';
import { emailService } from '../src/services/email.service.js';
import { config } from '../src/config/env.js';

describe('Organizations Microservice — Multi-Tenant & Membership Test Suite', () => {
  const app = createApp();

  const userOwner = {
    id: randomUUID(),
    email: 'owner@vyapaar.example.com'
  };

  const userAdmin = {
    id: randomUUID(),
    email: 'admin@vyapaar.example.com'
  };

  const userMember = {
    id: randomUUID(),
    email: 'member@vyapaar.example.com'
  };

  const userStranger = {
    id: randomUUID(),
    email: 'stranger@external.example.com'
  };

  const userInvitee = {
    id: randomUUID(),
    email: 'invitee@partner.example.com'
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
  const adminToken = createAuthToken(userAdmin);
  const memberToken = createAuthToken(userMember);
  const strangerToken = createAuthToken(userStranger);
  const inviteeToken = createAuthToken(userInvitee);

  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  beforeEach(async () => {
    emailService.clear();
    await OutboxEvent.destroy({ where: {} });
    await OrganizationInvitation.destroy({ where: {} });
    await OrganizationMember.destroy({ where: {} });
    await OrganizationSettings.destroy({ where: {} });
    await Organization.destroy({ where: {} });
  });

  describe('1. System Health & Infrastructure', () => {
    it('GET /health returns 200 with service details', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.service).toBe('organizations-service');
      expect(res.body.version).toBeDefined();
    });

    it('GET /api/v1/organizations/docs/openapi.json serves OpenAPI documentation', async () => {
      const res = await request(app).get('/api/v1/organizations/docs/openapi.json');
      expect(res.status).toBe(200);
      expect(res.body.openapi).toBe('3.0.3');
      expect(res.body.info.title).toContain('Organizations');
    });
  });

  describe('2. Organization Registration (POST /api/v1/organizations)', () => {
    it('creates an organization with owner membership, default settings, and transactional outbox events', async () => {
      const payload = {
        name: 'Apex Global Logistics',
        legal_name: 'Apex Global Logistics Private Limited',
        organization_code: 'apex-global',
        business_email: 'finance@apexglobal.example.com',
        business_phone: '+919876543210',
        website: 'https://apexglobal.example.com',
        gstin: '29ABCDE1234F1Z5',
        country: 'IN',
        settings: {
          default_currency: 'INR',
          timezone: 'Asia/Kolkata',
          date_format: 'DD/MM/YYYY'
        }
      };

      const res = await request(app)
        .post('/api/v1/organizations')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.name).toBe('Apex Global Logistics');
      expect(res.body.data.organization_code).toBe('apex-global');
      expect(res.body.data.current_user_role).toBe('owner');
      expect(res.body.data.settings).toBeDefined();
      expect(res.body.data.settings.default_currency).toBe('INR');

      // Verify DB records
      const orgId = res.body.data.id;
      const dbMember = await OrganizationMember.findOne({
        where: { organization_id: orgId, user_id: userOwner.id }
      });
      expect(dbMember).toBeDefined();
      expect(dbMember.membership_role).toBe('owner');
      expect(dbMember.membership_status).toBe('active');

      const dbSettings = await OrganizationSettings.findOne({
        where: { organization_id: orgId }
      });
      expect(dbSettings).toBeDefined();
      expect(dbSettings.timezone).toBe('Asia/Kolkata');

      // Verify Outbox Events
      const outboxRecords = await OutboxEvent.findAll({
        where: { aggregate_id: orgId }
      });
      expect(outboxRecords.length).toBeGreaterThanOrEqual(1);
      const orgCreatedEvent = outboxRecords.find((e) => e.event_type === 'vyapaar.organization.created');
      expect(orgCreatedEvent).toBeDefined();
      expect(orgCreatedEvent.payload.specversion).toBe('1.0');
      expect(orgCreatedEvent.payload.data.organization_code).toBe('apex-global');
    });

    it('rejects registration with duplicate organization_code with 409 Conflict', async () => {
      const payload = {
        name: 'Apex Logistics',
        organization_code: 'apex-code-unique'
      };

      const res1 = await request(app)
        .post('/api/v1/organizations')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send(payload);
      expect(res1.status).toBe(201);

      const res2 = await request(app)
        .post('/api/v1/organizations')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);
      expect(res2.status).toBe(409);
      expect(res2.body.error.code).toBe('CONFLICT');
    });

    it('rejects invalid organization code format with 422 Unprocessable Entity', async () => {
      const res = await request(app)
        .post('/api/v1/organizations')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          name: 'Invalid Org',
          organization_code: 'INVALID_CODE_SPACES!@#'
        });
      expect(res.status).toBe(422);
    });

    it('rejects unauthenticated request with 401 Unauthorized', async () => {
      const res = await request(app)
        .post('/api/v1/organizations')
        .send({ name: 'No Auth Org', organization_code: 'no-auth' });
      expect(res.status).toBe(401);
    });
  });

  describe('3. Multi-Tenant Organization Isolation & Listing (GET /api/v1/organizations)', () => {
    it('returns only organizations where authenticated user is an active member', async () => {
      // Create Org 1 for Owner
      const res1 = await request(app)
        .post('/api/v1/organizations')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Owner Org 1', organization_code: 'owner-org-1' });
      expect(res1.status).toBe(201);

      // Attempting to create a 2nd private shop for the same Owner must be rejected (409)
      const res2 = await request(app)
        .post('/api/v1/organizations')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Owner Org 2', organization_code: 'owner-org-2' });
      expect(res2.status).toBe(409);

      // Create Org 3 for Stranger
      const res3 = await request(app)
        .post('/api/v1/organizations')
        .set('Authorization', `Bearer ${strangerToken}`)
        .send({ name: 'Stranger Org', organization_code: 'stranger-org' });
      expect(res3.status).toBe(201);

      // Query as Owner: should see only their 1 private shop
      const ownerList = await request(app)
        .get('/api/v1/organizations')
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(ownerList.status).toBe(200);
      expect(ownerList.body.data.length).toBe(1);
      const codes = ownerList.body.data.map((o) => o.organization_code);
      expect(codes).toContain('owner-org-1');
      expect(codes).not.toContain('stranger-org');

      // Query as Stranger: should only see 1 organization
      const strangerList = await request(app)
        .get('/api/v1/organizations')
        .set('Authorization', `Bearer ${strangerToken}`);
      expect(strangerList.status).toBe(200);
      expect(strangerList.body.data.length).toBe(1);
      expect(strangerList.body.data[0].organization_code).toBe('stranger-org');
    });

    it('denies access to an organization details endpoint if user is not a member (403 Forbidden)', async () => {
      const created = await request(app)
        .post('/api/v1/organizations')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Private Org', organization_code: 'private-org' });
      const orgId = created.body.data.id;

      // Owner accesses own org: 200
      const ownerAccess = await request(app)
        .get(`/api/v1/organizations/${orgId}`)
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(ownerAccess.status).toBe(200);

      // Stranger tries to access org: 403 Forbidden
      const strangerAccess = await request(app)
        .get(`/api/v1/organizations/${orgId}`)
        .set('Authorization', `Bearer ${strangerToken}`);
      expect(strangerAccess.status).toBe(403);
      expect(strangerAccess.body.error.code).toBe('FORBIDDEN');
    });
  });

  describe('4. Organization Update, Suspension & Reactivation', () => {
    let orgId;

    beforeEach(async () => {
      const res = await request(app)
        .post('/api/v1/organizations')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          name: 'Nexus Corp',
          organization_code: 'nexus-corp',
          website: 'https://nexus.example.com'
        });
      orgId = res.body.data.id;

      // Add userAdmin as an admin
      await OrganizationMember.create({
        organization_id: orgId,
        user_id: userAdmin.id,
        membership_role: 'admin',
        membership_status: 'active',
        joined_at: new Date()
      });

      // Add userMember as regular member
      await OrganizationMember.create({
        organization_id: orgId,
        user_id: userMember.id,
        membership_role: 'member',
        membership_status: 'active',
        joined_at: new Date()
      });
    });

    it('allows owner or admin to update organization profile', async () => {
      const updateRes = await request(app)
        .patch(`/api/v1/organizations/${orgId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ legal_name: 'Nexus Technologies Limited', website: 'https://nexustech.example.com' });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.legal_name).toBe('Nexus Technologies Limited');
      expect(updateRes.body.data.website).toBe('https://nexustech.example.com');
    });

    it('forbids regular member from updating organization profile (403 Forbidden)', async () => {
      const res = await request(app)
        .patch(`/api/v1/organizations/${orgId}`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ name: 'Hacked Name' });

      expect(res.status).toBe(403);
    });

    it('owner can suspend organization, and subsequent operations are rejected with 403', async () => {
      // Suspend
      const suspendRes = await request(app)
        .post(`/api/v1/organizations/${orgId}/suspend`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ reason: 'Billing delinquency' });

      expect(suspendRes.status).toBe(200);
      expect(suspendRes.body.data.status).toBe('suspended');

      // Subsequent access by member returns 403 Forbidden
      const accessRes = await request(app)
        .get(`/api/v1/organizations/${orgId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(accessRes.status).toBe(403);
      expect(accessRes.body.error.message).toContain('Organization is suspended');

      // Admin cannot reactivate
      const adminReactivate = await request(app)
        .post(`/api/v1/organizations/${orgId}/reactivate`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminReactivate.status).toBe(403);

      // Owner reactivates
      const reactivateRes = await request(app)
        .post(`/api/v1/organizations/${orgId}/reactivate`)
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(reactivateRes.status).toBe(200);
      expect(reactivateRes.body.data.status).toBe('active');

      // Normal operations resume
      const resumeRes = await request(app)
        .get(`/api/v1/organizations/${orgId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(resumeRes.status).toBe(200);
    });
  });

  describe('5. Organization Settings Management', () => {
    let orgId;

    beforeEach(async () => {
      const res = await request(app)
        .post('/api/v1/organizations')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Settings Org', organization_code: 'settings-org' });
      orgId = res.body.data.id;

      await OrganizationMember.create({
        organization_id: orgId,
        user_id: userMember.id,
        membership_role: 'member',
        membership_status: 'active'
      });
    });

    it('allows member to view settings', async () => {
      const res = await request(app)
        .get(`/api/v1/organizations/${orgId}/settings`)
        .set('Authorization', `Bearer ${memberToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.default_currency).toBe('INR');
      expect(res.body.data.timezone).toBe('Asia/Kolkata');
    });

    it('allows owner to update settings and rejects member from updating', async () => {
      // Member update attempt rejected
      const failRes = await request(app)
        .patch(`/api/v1/organizations/${orgId}/settings`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ default_currency: 'USD' });
      expect(failRes.status).toBe(403);

      // Owner update succeeds
      const successRes = await request(app)
        .patch(`/api/v1/organizations/${orgId}/settings`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ default_currency: 'USD', timezone: 'America/New_York', fiscal_year_start_month: 1 });
      expect(successRes.status).toBe(200);
      expect(successRes.body.data.default_currency).toBe('USD');
      expect(successRes.body.data.timezone).toBe('America/New_York');
      expect(successRes.body.data.fiscal_year_start_month).toBe(1);
    });
  });

  describe('6. Membership Management & Owner Safeguards', () => {
    let orgId;
    let ownerMemberId;
    let targetMemberId;

    beforeEach(async () => {
      const res = await request(app)
        .post('/api/v1/organizations')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Safeguard Org', organization_code: 'safeguard-org' });
      orgId = res.body.data.id;

      const ownerRec = await OrganizationMember.findOne({
        where: { organization_id: orgId, user_id: userOwner.id }
      });
      ownerMemberId = ownerRec.id;

      const memberRec = await OrganizationMember.create({
        organization_id: orgId,
        user_id: userMember.id,
        membership_role: 'member',
        membership_status: 'active',
        joined_at: new Date()
      });
      targetMemberId = memberRec.id;
    });

    it('GET /members lists members with pagination and GET /members/me returns current user membership', async () => {
      const listRes = await request(app)
        .get(`/api/v1/organizations/${orgId}/members`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(listRes.status).toBe(200);
      expect(listRes.body.data.length).toBe(2);

      const meRes = await request(app)
        .get(`/api/v1/organizations/${orgId}/members/me`)
        .set('Authorization', `Bearer ${memberToken}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.data.user_id).toBe(userMember.id);
      expect(meRes.body.data.membership_role).toBe('member');
    });

    it('owner can promote member to admin', async () => {
      const res = await request(app)
        .patch(`/api/v1/organizations/${orgId}/members/${targetMemberId}/role`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ role: 'admin' });

      expect(res.status).toBe(200);
      expect(res.body.data.membership_role).toBe('admin');
    });

    it('CRITICAL SAFEGUARD: Prevents demoting the last remaining active owner (403 Forbidden)', async () => {
      const res = await request(app)
        .patch(`/api/v1/organizations/${orgId}/members/${ownerMemberId}/role`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ role: 'admin' });

      expect(res.status).toBe(403);
      expect(res.body.error.message).toContain('Cannot demote the last remaining active owner');
    });

    it('CRITICAL SAFEGUARD: Prevents removing or suspending the last remaining active owner (403 Forbidden)', async () => {
      // Suspend attempt
      const suspendRes = await request(app)
        .patch(`/api/v1/organizations/${orgId}/members/${ownerMemberId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ status: 'suspended' });
      expect(suspendRes.status).toBe(403);
      expect(suspendRes.body.error.message).toContain('Cannot suspend the last remaining active owner');

      // Remove attempt
      const removeRes = await request(app)
        .delete(`/api/v1/organizations/${orgId}/members/${ownerMemberId}`)
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(removeRes.status).toBe(403);
      expect(removeRes.body.error.message).toContain('Cannot remove the last remaining active owner');
    });

    it('allows demoting an owner if a second active owner exists', async () => {
      // Promote member to second owner
      await request(app)
        .patch(`/api/v1/organizations/${orgId}/members/${targetMemberId}/role`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ role: 'owner' });

      // Demoting original owner is now allowed
      const res = await request(app)
        .patch(`/api/v1/organizations/${orgId}/members/${ownerMemberId}/role`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ role: 'admin' });

      expect(res.status).toBe(200);
      expect(res.body.data.membership_role).toBe('admin');
    });

    it('allows owner to remove a regular member and records MEMBERSHIP_REMOVED outbox event', async () => {
      const res = await request(app)
        .delete(`/api/v1/organizations/${orgId}/members/${targetMemberId}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.membership_status).toBe('removed');

      const outbox = await OutboxEvent.findOne({
        where: { event_type: 'vyapaar.membership.removed', aggregate_id: targetMemberId }
      });
      expect(outbox).toBeDefined();
    });
  });

  describe('7. Organization Invitation Lifecycle & Security', () => {
    let orgId;

    beforeEach(async () => {
      const res = await request(app)
        .post('/api/v1/organizations')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Invite Org', organization_code: 'invite-org' });
      orgId = res.body.data.id;
    });

    it('full invitation lifecycle: create -> duplicate check -> email dispatch -> accept -> membership created', async () => {
      // 1. Create invitation
      const inviteRes = await request(app)
        .post(`/api/v1/organizations/${orgId}/invitations`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          email: userInvitee.email,
          role: 'admin'
        });

      expect(inviteRes.status).toBe(201);
      expect(inviteRes.body.data.invited_email).toBe(userInvitee.email);
      expect(inviteRes.body.data.proposed_membership_role).toBe('admin');
      expect(inviteRes.body.data.status).toBe('pending');
      const token = inviteRes.body.data.invitation_token;
      expect(token).toBeDefined();

      // Check simulated email
      const sentEmails = emailService.getRecentEmails();
      expect(sentEmails.length).toBe(1);
      expect(sentEmails[0].to).toBe(userInvitee.email);
      expect(sentEmails[0].data.role).toBe('admin');

      // 2. Duplicate active invitation rejected
      const dupRes = await request(app)
        .post(`/api/v1/organizations/${orgId}/invitations`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          email: userInvitee.email,
          role: 'member'
        });
      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error.message).toContain('already pending');

      // 3. Security: Accepting with mismatched authenticated email is rejected (403 Forbidden)
      const fraudRes = await request(app)
        .post('/api/v1/invitations/accept')
        .set('Authorization', `Bearer ${strangerToken}`)
        .send({ token });
      expect(fraudRes.status).toBe(403);
      expect(fraudRes.body.error.message).toContain('does not match');

      // 4. Accepting with valid matching email succeeds
      const acceptRes = await request(app)
        .post('/api/v1/invitations/accept')
        .set('Authorization', `Bearer ${inviteeToken}`)
        .send({ token });

      expect(acceptRes.status).toBe(200);
      expect(acceptRes.body.data.membership).toBeDefined();
      expect(acceptRes.body.data.membership.user_id).toBe(userInvitee.id);
      expect(acceptRes.body.data.membership.membership_role).toBe('admin');
      expect(acceptRes.body.data.membership.membership_status).toBe('active');

      // 5. Token reuse rejected (409 Conflict)
      const reuseRes = await request(app)
        .post('/api/v1/invitations/accept')
        .set('Authorization', `Bearer ${inviteeToken}`)
        .send({ token });
      expect(reuseRes.status).toBe(409);
    });

    it('owner can revoke invitation and revoked invitation cannot be accepted', async () => {
      const inviteRes = await request(app)
        .post(`/api/v1/organizations/${orgId}/invitations`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          email: userInvitee.email,
          role: 'member'
        });
      const token = inviteRes.body.data.invitation_token;
      const inviteId = inviteRes.body.data.id;

      // Revoke
      const revokeRes = await request(app)
        .delete(`/api/v1/organizations/${orgId}/invitations/${inviteId}`)
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(revokeRes.status).toBe(200);
      expect(revokeRes.body.data.status).toBe('revoked');

      // Attempt accept
      const acceptRes = await request(app)
        .post('/api/v1/invitations/accept')
        .set('Authorization', `Bearer ${inviteeToken}`)
        .send({ token });
      expect(acceptRes.status).toBe(409);
      expect(acceptRes.body.error.message).toContain('revoked');
    });
  });
});

