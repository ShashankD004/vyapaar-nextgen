import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { createApp } from '../../src/app.js';
import { sequelize } from '../../src/config/database.js';
import { tenantStatusService } from '../../src/services/tenant-status.service.js';
import { handleOrganizationEvent } from '../../src/consumers/organization.consumer.js';
import {
  Customer,
  CustomerContact,
  CustomerAddress,
  CustomerTag,
  CustomerTagAssignment,
  CustomerNote,
  CustomerActivity,
  CustomerCodeSequence,
  OutboxEvent
} from '../../src/models/index.js';
import { createTestToken } from '../helpers/test-setup.js';

describe('Customers Microservice — Multi-Tenancy & RBAC Security Suite (V7)', () => {
  const app = createApp();

  const orgA = randomUUID();
  const orgB = randomUUID();

  const userAdminA = { id: randomUUID(), email: 'adminA@orgA.example', role: 'admin' };
  const userViewerA = { id: randomUUID(), email: 'viewerA@orgA.example', role: 'viewer' };
  const userCollectionsA = { id: randomUUID(), email: 'colA@orgA.example', role: 'collections_agent' };
  const userAdminB = { id: randomUUID(), email: 'adminB@orgB.example', role: 'admin' };
  const userNoPerms = { id: randomUUID(), email: 'noperms@orgA.example', role: 'user' };

  const tokenAdminA = createTestToken(userAdminA, ['customers.read', 'customers.create', 'customers.update', 'customers.archive']);
  const tokenCreatorOnlyA = createTestToken(userAdminA, ['customers.read', 'customers.create']);
  const tokenViewerA = createTestToken(userViewerA, ['customers.read']);
  const tokenCollectionsA = createTestToken(userCollectionsA, ['customers.read']);
  const tokenAdminB = createTestToken(userAdminB, ['customers.read', 'customers.create', 'customers.update', 'customers.archive']);
  const tokenNoPerms = createTestToken(userNoPerms, []);
  const tokenNoClaims = createTestToken(userNoPerms, null); // Forces live Access Control lookup or deny-by-default

  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  beforeEach(async () => {
    tenantStatusService.clear();
    await OutboxEvent.destroy({ where: {} });
    await CustomerActivity.destroy({ where: {} });
    await CustomerNote.destroy({ where: {} });
    await CustomerTagAssignment.destroy({ where: {} });
    await CustomerTag.destroy({ where: {} });
    await CustomerAddress.destroy({ where: {} });
    await CustomerContact.destroy({ where: {} });
    await Customer.destroy({ where: {} });
    await CustomerCodeSequence.destroy({ where: {} });
  });

  it('rejects unauthenticated requests with 401 Unauthorized', async () => {
    const res = await request(app)
      .get('/api/v1/customers')
      .set('X-Organization-Id', orgA);

    expect(res.status).toBe(401);
  });

  it('rejects requests missing organization context with 400 Bad Request', async () => {
    const res = await request(app)
      .get('/api/v1/customers')
      .set('Authorization', `Bearer ${tokenAdminA}`);

    expect(res.status).toBe(400);
  });

  it('enforces Deny-by-Default when user has empty permissions or unreachable Access Control service', async () => {
    const r1 = await request(app)
      .get('/api/v1/customers')
      .set('Authorization', `Bearer ${tokenNoPerms}`)
      .set('X-Organization-Id', orgA);
    expect(r1.status).toBe(403);

    const r2 = await request(app)
      .get('/api/v1/customers')
      .set('Authorization', `Bearer ${tokenNoClaims}`)
      .set('X-Organization-Id', orgA);
    expect(r2.status).toBe(403);
  });

  it('restricts Viewers and Collections Agents from creating, updating, or archiving customers', async () => {
    const cust = await request(app)
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${tokenAdminA}`)
      .set('X-Organization-Id', orgA)
      .send({ customerName: 'Target Org A Customer' });
    const custId = cust.body.data.id;

    // Viewer can read
    const viewerRead = await request(app)
      .get(`/api/v1/customers/${custId}`)
      .set('Authorization', `Bearer ${tokenViewerA}`)
      .set('X-Organization-Id', orgA);
    expect(viewerRead.status).toBe(200);

    // Viewer & Collections Agent denied write actions
    const viewerCreate = await request(app)
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${tokenViewerA}`)
      .set('X-Organization-Id', orgA)
      .send({ customerName: 'Unauthorized' });
    expect(viewerCreate.status).toBe(403);

    const colUpdate = await request(app)
      .patch(`/api/v1/customers/${custId}`)
      .set('Authorization', `Bearer ${tokenCollectionsA}`)
      .set('X-Organization-Id', orgA)
      .send({ customerName: 'Tampered' });
    expect(colUpdate.status).toBe(403);

    const colArchive = await request(app)
      .delete(`/api/v1/customers/${custId}`)
      .set('Authorization', `Bearer ${tokenCollectionsA}`)
      .set('X-Organization-Id', orgA);
    expect(colArchive.status).toBe(403);
  });

  it('blocks manual customerCode override unless caller holds update/manage permission', async () => {
    const res = await request(app)
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${tokenCreatorOnlyA}`)
      .set('X-Organization-Id', orgA)
      .send({ customerName: 'Manual Code Attempt', customerCode: 'CUSTOM-001' });

    expect(res.status).toBe(403);
  });

  it('blocks operations for suspended organizations and suspended/removed members with 403', async () => {
    await handleOrganizationEvent({
      type: 'organization.suspended.v1',
      data: { id: orgA }
    });

    const suspendedOrgRes = await request(app)
      .get('/api/v1/customers')
      .set('Authorization', `Bearer ${tokenAdminA}`)
      .set('X-Organization-Id', orgA);
    expect(suspendedOrgRes.status).toBe(403);
    expect(suspendedOrgRes.body.error.message).toContain('Organization is suspended');

    // Reactivate org, then suspend member
    await handleOrganizationEvent({
      type: 'organization.reactivated.v1',
      data: { id: orgA }
    });

    await handleOrganizationEvent({
      type: 'membership.updated.v1',
      data: { organization_id: orgA, user_id: userAdminA.id, membership_status: 'suspended' }
    });

    const suspendedMemberRes = await request(app)
      .get('/api/v1/customers')
      .set('Authorization', `Bearer ${tokenAdminA}`)
      .set('X-Organization-Id', orgA);
    expect(suspendedMemberRes.status).toBe(403);
    expect(suspendedMemberRes.body.error.message).toContain('suspended');
  });

  it('enforces strict Cross-Tenant Isolation between Organization A and Organization B', async () => {
    // Seed Customers in Org A and Org B
    const a1Res = await request(app)
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${tokenAdminA}`)
      .set('X-Organization-Id', orgA)
      .send({
        customerName: 'OrgA Confidential Client',
        gstin: '29ABCDE1234F1Z5',
        email: 'secret@orga.example',
        notes: 'Top secret Org A note'
      });
    const custA = a1Res.body.data;

    await request(app)
      .post(`/api/v1/customers/${custA.id}/notes`)
      .set('Authorization', `Bearer ${tokenAdminA}`)
      .set('X-Organization-Id', orgA)
      .send({ note: 'Private internal note A' });

    const contactARes = await request(app)
      .post(`/api/v1/customers/${custA.id}/contacts`)
      .set('Authorization', `Bearer ${tokenAdminA}`)
      .set('X-Organization-Id', orgA)
      .send({ contactName: 'OrgA Contact' });
    const contactA = contactARes.body.data;

    const tagARes = await request(app)
      .post('/api/v1/customers/tags')
      .set('Authorization', `Bearer ${tokenAdminA}`)
      .set('X-Organization-Id', orgA)
      .send({ tagName: 'OrgA Private Tag' });
    const tagA = tagARes.body.data;

    const b1Res = await request(app)
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${tokenAdminB}`)
      .set('X-Organization-Id', orgB)
      .send({ customerName: 'OrgB Regular Client' });
    const custB = b1Res.body.data;

    // 1. Org B cannot list Org A customers
    const listB = await request(app)
      .get('/api/v1/customers')
      .set('Authorization', `Bearer ${tokenAdminB}`)
      .set('X-Organization-Id', orgB);
    expect(listB.body.data.length).toBe(1);
    expect(listB.body.data[0].id).toBe(custB.id);

    // 2. Org B cannot read Org A customer ID
    const readAFromB = await request(app)
      .get(`/api/v1/customers/${custA.id}`)
      .set('Authorization', `Bearer ${tokenAdminB}`)
      .set('X-Organization-Id', orgB);
    expect(readAFromB.status).toBe(404);

    // 3. Org B cannot update or archive Org A customer
    const updAFromB = await request(app)
      .patch(`/api/v1/customers/${custA.id}`)
      .set('Authorization', `Bearer ${tokenAdminB}`)
      .set('X-Organization-Id', orgB)
      .send({ customerName: 'Cross Tenant Attack' });
    expect(updAFromB.status).toBe(404);

    const delAFromB = await request(app)
      .delete(`/api/v1/customers/${custA.id}`)
      .set('Authorization', `Bearer ${tokenAdminB}`)
      .set('X-Organization-Id', orgB);
    expect(delAFromB.status).toBe(404);

    // 4. Org B cannot add or modify Org A contacts
    const addContactFromB = await request(app)
      .post(`/api/v1/customers/${custA.id}/contacts`)
      .set('Authorization', `Bearer ${tokenAdminB}`)
      .set('X-Organization-Id', orgB)
      .send({ contactName: 'Intruder' });
    expect(addContactFromB.status).toBe(404);

    const updContactFromB = await request(app)
      .patch(`/api/v1/customers/${custA.id}/contacts/${contactA.id}`)
      .set('Authorization', `Bearer ${tokenAdminB}`)
      .set('X-Organization-Id', orgB)
      .send({ contactName: 'Hijacked' });
    expect(updContactFromB.status).toBe(404);

    // 5. Org B cannot read Org A notes or activity
    const notesFromB = await request(app)
      .get(`/api/v1/customers/${custA.id}/notes`)
      .set('Authorization', `Bearer ${tokenAdminB}`)
      .set('X-Organization-Id', orgB);
    expect(notesFromB.status).toBe(404);

    const actFromB = await request(app)
      .get(`/api/v1/customers/${custA.id}/activity`)
      .set('Authorization', `Bearer ${tokenAdminB}`)
      .set('X-Organization-Id', orgB);
    expect(actFromB.status).toBe(404);

    // 6. Org B cannot assign Org A tags to Org B customer
    const crossTagAssign = await request(app)
      .post(`/api/v1/customers/${custB.id}/tags`)
      .set('Authorization', `Bearer ${tokenAdminB}`)
      .set('X-Organization-Id', orgB)
      .send({ tagId: tagA.id });
    expect(crossTagAssign.status).toBe(404);

    // 7. Org B cannot inspect duplicate matches from Org A
    const dupFromB = await request(app)
      .post('/api/v1/customers/duplicates/check')
      .set('Authorization', `Bearer ${tokenAdminB}`)
      .set('X-Organization-Id', orgB)
      .send({ gstin: '29ABCDE1234F1Z5', email: 'secret@orga.example' });
    expect(dupFromB.status).toBe(200);
    expect(dupFromB.body.data.hasDuplicates).toBe(false);

    // 8. Client-supplied organizationId / organization_id in body cannot bypass tenant isolation
    const tamperCreate = await request(app)
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${tokenAdminB}`)
      .set('X-Organization-Id', orgB)
      .send({
        organizationId: orgA,
        organization_id: orgA,
        customerName: 'Tamper Tenant Body Test'
      });
    expect(tamperCreate.status).toBe(201);
    expect(tamperCreate.body.data.organization_id).toBe(orgB);
  });
});
