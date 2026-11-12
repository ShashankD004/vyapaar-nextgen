import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { createApp } from '../../src/app.js';
import { sequelize } from '../../src/config/database.js';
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

describe('Customers Microservice — CRUD, Contacts, Addresses, Tags, Credit Terms & Duplicates (V1-V6)', () => {
  const app = createApp();
  const orgId = randomUUID();
  const actorUser = { id: randomUUID(), email: 'ops@vyapaar.example.com', role: 'admin' };
  const token = createTestToken(actorUser);

  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  beforeEach(async () => {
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

  // =========================================================================
  // V1. Customer CRUD & Lifecycle
  // =========================================================================
  describe('V1. Customer CRUD & Lifecycle', () => {
    it('POST /api/v1/customers creates customer with auto-generated code, GSTIN validation, and activity record', async () => {
      const res = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({
          customerName: 'ABC Technologies Private Limited',
          customerType: 'business',
          email: 'Accounts@ABCTech.example',
          phone: '9876543210',
          gstin: '29ABCDE1234F1Z5',
          pan: 'ABCDE1234F',
          industry: 'Information Technology',
          category: 'Enterprise',
          currency: 'INR',
          creditLimit: '500000.00',
          paymentTermsDays: 30,
          notes: 'Enterprise technology customer'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.customer_code).toBe('CUS-000001');
      expect(res.body.data.customer_name).toBe('ABC Technologies Private Limited');
      expect(res.body.data.email).toBe('accounts@abctech.example');
      expect(res.body.data.gstin).toBe('29ABCDE1234F1Z5');
      expect(Number(res.body.data.credit_limit)).toBe(500000);
      expect(res.body.data.payment_terms_days).toBe(30);
      expect(res.body.data.created_by).toBe(actorUser.id);
      expect(res.body.data.activities.length).toBeGreaterThanOrEqual(1);
    });

    it('supports international individual customers without GSTIN or PAN', async () => {
      const res = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({
          customerName: 'Jane Global Consulting LLC',
          customerType: 'individual',
          currency: 'USD',
          creditLimit: '2500.50',
          paymentTermsDays: 15,
          gstin: '',
          pan: ''
        });

      expect(res.status).toBe(201);
      expect(res.body.data.customer_type).toBe('individual');
      expect(res.body.data.gstin).toBeNull();
      expect(res.body.data.currency).toBe('USD');
    });

    it('rejects invalid GSTIN, invalid email, and missing customerName', async () => {
      const res = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({
          customerName: 'X',
          email: 'not-an-email',
          gstin: 'INVALID_GSTIN'
        });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
    });

    it('GET /api/v1/customers supports pagination, search, filtering, and sorting', async () => {
      await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({
          customerName: 'Alpha Manufacturing Ltd',
          customerType: 'business',
          category: 'Enterprise',
          gstin: '29ABCDE1234F1Z5'
        });

      await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({
          customerName: 'Beta Retail Store',
          customerType: 'individual',
          category: 'SME'
        });

      const searchRes = await request(app)
        .get('/api/v1/customers?search=Alpha&status=active&sortBy=customerName&sortOrder=asc&page=1&limit=10')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId);

      expect(searchRes.status).toBe(200);
      expect(searchRes.body.data.length).toBe(1);
      expect(searchRes.body.data[0].customer_name).toBe('Alpha Manufacturing Ltd');
      expect(searchRes.body.pagination.total).toBe(1);
      expect(searchRes.body.pagination.page).toBe(1);

      const hasGstinRes = await request(app)
        .get('/api/v1/customers?hasGstin=true')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId);

      expect(hasGstinRes.status).toBe(200);
      expect(hasGstinRes.body.data.length).toBe(1);
    });

    it('PATCH /api/v1/customers/:id updates details while preserving customer code', async () => {
      const created = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ customerName: 'Original Corp' });

      const id = created.body.data.id;
      const originalCode = created.body.data.customer_code;

      const updated = await request(app)
        .patch(`/api/v1/customers/${id}`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({
          customerName: 'Updated Corp Pvt Ltd',
          category: 'Strategic',
          customerCode: 'HACKED-999'
        });

      expect(updated.status).toBe(200);
      expect(updated.body.data.customer_name).toBe('Updated Corp Pvt Ltd');
      expect(updated.body.data.customer_code).toBe(originalCode);
    });

    it('DELETE archives customer, blocks mutations, and POST /restore restores safely', async () => {
      const created = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ customerName: 'Lifecycle Test Co' });

      const id = created.body.data.id;
      const code = created.body.data.customer_code;

      const archiveRes = await request(app)
        .delete(`/api/v1/customers/${id}`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId);

      expect(archiveRes.status).toBe(200);
      expect(archiveRes.body.data.status).toBe('archived');
      expect(archiveRes.body.data.archived_at).not.toBeNull();

      // Mutations blocked on archived customer
      const blockedUpdate = await request(app)
        .patch(`/api/v1/customers/${id}`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ customerName: 'Should Fail' });

      expect(blockedUpdate.status).toBe(400);

      // Restore preserves code
      const restoreRes = await request(app)
        .post(`/api/v1/customers/${id}/restore`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId);

      expect(restoreRes.status).toBe(200);
      expect(restoreRes.body.data.status).toBe('active');
      expect(restoreRes.body.data.customer_code).toBe(code);
    });
  });

  // =========================================================================
  // V2. Contacts Management
  // =========================================================================
  describe('V2. Customer Contacts Management', () => {
    it('supports multiple contacts and enforces a single primary contact', async () => {
      const custRes = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ customerName: 'Contact Org Ltd' });
      const custId = custRes.body.data.id;

      const c1 = await request(app)
        .post(`/api/v1/customers/${custId}/contacts`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ contactName: 'Priya Sharma', email: 'priya@contact.com', isPrimary: true });

      expect(c1.status).toBe(201);
      expect(c1.body.data.is_primary).toBe(true);

      const c2 = await request(app)
        .post(`/api/v1/customers/${custId}/contacts`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ contactName: 'Rahul Verma', email: 'rahul@contact.com', isPrimary: true });

      expect(c2.status).toBe(201);
      expect(c2.body.data.is_primary).toBe(true);

      const listRes = await request(app)
        .get(`/api/v1/customers/${custId}/contacts`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId);

      const primaries = listRes.body.data.filter((c) => c.is_primary);
      expect(primaries.length).toBe(1);
      expect(primaries[0].id).toBe(c2.body.data.id);

      // Explicitly switch primary back to c1
      const switchRes = await request(app)
        .patch(`/api/v1/customers/${custId}/contacts/${c1.body.data.id}/primary`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId);

      expect(switchRes.status).toBe(200);
      expect(switchRes.body.data.is_primary).toBe(true);
    });
  });

  // =========================================================================
  // V3. Addresses Management
  // =========================================================================
  describe('V3. Customer Addresses Management', () => {
    it('supports billing, shipping, and international addresses with single default per type', async () => {
      const custRes = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ customerName: 'Global Imports Inc' });
      const custId = custRes.body.data.id;

      const b1 = await request(app)
        .post(`/api/v1/customers/${custId}/addresses`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({
          addressType: 'billing',
          addressLine1: '100 Main Street',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US',
          isDefault: true
        });
      expect(b1.status).toBe(201);

      const b2 = await request(app)
        .post(`/api/v1/customers/${custId}/addresses`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({
          addressType: 'billing',
          addressLine1: '200 Market Ave',
          city: 'San Francisco',
          state: 'CA',
          country: 'US',
          isDefault: true
        });
      expect(b2.status).toBe(201);

      const s1 = await request(app)
        .post(`/api/v1/customers/${custId}/addresses`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({
          addressType: 'shipping',
          addressLine1: 'Warehouse 9',
          city: 'Bengaluru',
          country: 'IN',
          isDefault: true
        });
      expect(s1.status).toBe(201);

      const listRes = await request(app)
        .get(`/api/v1/customers/${custId}/addresses`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId);

      const defaultBilling = listRes.body.data.filter(
        (a) => a.address_type === 'billing' && a.is_default
      );
      const defaultShipping = listRes.body.data.filter(
        (a) => a.address_type === 'shipping' && a.is_default
      );
      expect(defaultBilling.length).toBe(1);
      expect(defaultBilling[0].id).toBe(b2.body.data.id);
      expect(defaultShipping.length).toBe(1);
    });
  });

  // =========================================================================
  // V4. Tags & Categories
  // =========================================================================
  describe('V4. Customer Tags Management', () => {
    it('creates, updates, assigns, filters, and removes tags without duplicates', async () => {
      const tagRes = await request(app)
        .post('/api/v1/customers/tags')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ tagName: 'Strategic Account', description: 'Top tier B2B accounts' });

      expect(tagRes.status).toBe(201);
      const tagId = tagRes.body.data.id;

      // Duplicate tag rejected
      const dupTag = await request(app)
        .post('/api/v1/customers/tags')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ tagName: 'Strategic Account' });
      expect(dupTag.status).toBe(409);

      // Update tag
      const updTag = await request(app)
        .patch(`/api/v1/customers/tags/${tagId}`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ tagName: 'VIP Strategic' });
      expect(updTag.status).toBe(200);
      expect(updTag.body.data.tag_name).toBe('VIP Strategic');

      const cust = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ customerName: 'Tagged Customer Co' });
      const custId = cust.body.data.id;

      // Assign tag
      const assignRes = await request(app)
        .post(`/api/v1/customers/${custId}/tags`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ tagId });
      expect(assignRes.status).toBe(200);

      // Filter customers by tag
      const filterRes = await request(app)
        .get(`/api/v1/customers?tagId=${tagId}`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId);
      expect(filterRes.body.data.length).toBe(1);
      expect(filterRes.body.data[0].id).toBe(custId);

      // Remove tag
      const removeRes = await request(app)
        .delete(`/api/v1/customers/${custId}/tags/${tagId}`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId);
      expect(removeRes.status).toBe(200);
    });
  });

  // =========================================================================
  // V5. Credit Terms & Precision
  // =========================================================================
  describe('V5. Credit Terms Configuration', () => {
    it('updates credit terms with numeric precision and rejects negative values', async () => {
      const cust = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ customerName: 'Credit Policy Test Co' });
      const custId = cust.body.data.id;

      const upd = await request(app)
        .patch(`/api/v1/customers/${custId}/credit-terms`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({
          creditLimit: '750000.75',
          paymentTermsDays: 45,
          currency: 'INR',
          creditStatus: 'on_hold',
          creditNotes: 'Pending credit review'
        });

      expect(upd.status).toBe(200);
      expect(upd.body.data.creditLimit).toBe('750000.75');
      expect(upd.body.data.paymentTermsDays).toBe(45);
      expect(upd.body.data.creditStatus).toBe('on_hold');

      const negLimit = await request(app)
        .patch(`/api/v1/customers/${custId}/credit-terms`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ creditLimit: -100 });
      expect(negLimit.status).toBe(422);

      const negTerms = await request(app)
        .patch(`/api/v1/customers/${custId}/credit-terms`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ paymentTermsDays: -5 });
      expect(negTerms.status).toBe(422);
    });
  });

  // =========================================================================
  // V6. Duplicate Detection
  // =========================================================================
  describe('V6. Duplicate Detection Engine', () => {
    it('detects duplicate GSTIN (high), email/phone (medium), similar names, and allows legitimate shared contacts', async () => {
      await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({
          customerName: 'Apex Systems Pvt Ltd',
          email: 'billing@apex.example',
          phone: '+91 9876543210',
          gstin: '29ABCDE1234F1Z5'
        });

      const gstinCheck = await request(app)
        .post('/api/v1/customers/duplicates/check')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ gstin: '29ABCDE1234F1Z5' });

      expect(gstinCheck.status).toBe(200);
      expect(gstinCheck.body.data.hasDuplicates).toBe(true);
      expect(gstinCheck.body.data.matches[0].confidence).toBe('high');
      expect(gstinCheck.body.data.matches[0].reasons).toContain('Exact GSTIN match');

      const emailPhoneCheck = await request(app)
        .post('/api/v1/customers/duplicates/check')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({
          customerName: 'Apex Systems',
          email: 'billing@apex.example',
          phone: '9876543210'
        });

      expect(emailPhoneCheck.status).toBe(200);
      expect(emailPhoneCheck.body.data.hasDuplicates).toBe(true);
      expect(emailPhoneCheck.body.data.matches[0].confidence).toBe('medium');

      // Legitimate related company sharing parent contact email/phone MUST STILL BE ALLOWED to create
      const relatedCompany = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({
          customerName: 'Apex Logistics Subsidiary Ltd',
          email: 'billing@apex.example',
          phone: '+91 9876543210'
        });
      expect(relatedCompany.status).toBe(201);
    });
  });

  // =========================================================================
  // Notes & Chronological Activity
  // =========================================================================
  describe('Customer Notes, Activity Timeline & Dashboard Stats', () => {
    it('adds immutable notes, records activity timeline, and aggregates real dashboard stats', async () => {
      const cust = await request(app)
        .post('/api/v1/customers')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ customerName: 'Stats & Notes Corp', customerType: 'business' });
      const custId = cust.body.data.id;

      const noteRes = await request(app)
        .post(`/api/v1/customers/${custId}/notes`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId)
        .send({ note: 'Confirmed Net-30 payment schedule with CFO' });
      expect(noteRes.status).toBe(201);

      const notesList = await request(app)
        .get(`/api/v1/customers/${custId}/notes`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId);
      expect(notesList.body.data.length).toBe(1);

      const activityRes = await request(app)
        .get(`/api/v1/customers/${custId}/activity`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId);
      expect(activityRes.status).toBe(200);
      expect(activityRes.body.data.length).toBe(2); // CUSTOMER_CREATED + NOTE_ADDED

      const statsRes = await request(app)
        .get('/api/v1/customers/stats/dashboard')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Organization-Id', orgId);
      expect(statsRes.status).toBe(200);
      expect(statsRes.body.data.total).toBe(1);
      expect(statsRes.body.data.active).toBe(1);
      expect(statsRes.body.data.business).toBe(1);
    });
  });
});
