import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { sequelize } from '../src/config/database.js';
import { config } from '../src/config/env.js';
import { ExportJob, OutboxEvent } from '../src/models/index.js';
import { exportService } from '../src/services/export.service.js';
import {
  registerTestSourceProvider,
  clearTestSourceProviders
} from '../src/services/source-adapter.service.js';

const app = createApp();

const ALL_EXPORT_PERMS = [
  'customers.read',
  'customers.export',
  'products.read',
  'products.cost.read',
  'products.export',
  'invoices.read',
  'invoices.export',
  'payments.read',
  'payments.export',
  'credit_notes.read',
  'credit_notes.export',
  'audit.read',
  'audit.export',
  'roles.read'
];

function makeToken(userId, orgId, permissions = ALL_EXPORT_PERMS) {
  return jwt.sign(
    {
      sub: userId,
      email: 'raghavendra.gowda@example.com',
      role: 'finance_manager',
      organizationId: orgId,
      permissions
    },
    config.jwt.secret,
    {
      algorithm: 'HS256',
      issuer: config.jwt.issuer,
      audience: config.jwt.audience,
      expiresIn: '1h'
    }
  );
}

describe('Module 18 — Exports Microservice Security, Formats & Queue Tests', () => {
  const orgId = randomUUID();
  const otherOrgId = randomUUID();
  const userId = randomUUID();
  const secondUserId = randomUUID();

  let adminToken;
  let limitedToken;
  let secondUserToken;
  let otherOrgToken;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
    adminToken = makeToken(userId, orgId, ALL_EXPORT_PERMS);
    limitedToken = makeToken(userId, orgId, ['products.read', 'products.export']); // lacks products.cost.read
    secondUserToken = makeToken(secondUserId, orgId, ['credit_notes.read', 'credit_notes.export']);
    otherOrgToken = makeToken(randomUUID(), otherOrgId, ALL_EXPORT_PERMS);
  });

  beforeEach(async () => {
    await sequelize.sync({ force: true });
    clearTestSourceProviders();
  });

  afterAll(async () => {
    clearTestSourceProviders();
    await sequelize.close();
    await fs.rm(path.resolve(config.storage.dir), { recursive: true, force: true }).catch(() => {});
  });

  it('EX1: exposes health, readiness, OpenAPI, templates, and formats', async () => {
    const [h, r, docs, tpl, fmt] = await Promise.all([
      request(app).get('/health'),
      request(app).get('/ready'),
      request(app).get('/api/v1/exports/docs/openapi.json'),
      request(app)
        .get('/api/v1/exports/templates')
        .set('Authorization', `Bearer ${adminToken}`)
        .set('x-organization-id', orgId),
      request(app)
        .get('/api/v1/exports/formats')
        .set('Authorization', `Bearer ${adminToken}`)
        .set('x-organization-id', orgId)
    ]);

    expect(h.status).toBe(200);
    expect(h.body.service).toBe('export-service');
    expect(r.status).toBe(200);
    expect(tpl.status).toBe(200);
    expect(tpl.body.data.length).toBeGreaterThanOrEqual(10);
    expect(fmt.body.data).toEqual(['csv', 'xlsx', 'pdf', 'json']);
    expect(docs.body.openapi).toBe('3.0.3');
  });

  it('EX2: exports credit_notes as CSV with formula-injection neutralization and exact decimal preservation', async () => {
    registerTestSourceProvider('credit_notes', async () => [
      {
        credit_note_number: 'CN-FY2627-000001',
        invoice_number_snapshot: 'INV-2627-000101',
        customer_name: '=CMD("calc") Namma Industrial Supplies',
        issue_date: '2026-11-20',
        reason_code: 'goods_returned',
        currency: 'INR',
        taxable_amount: '2000.00',
        tax_amount: '360.00',
        total_amount: '2360.00',
        applied_amount: '-1250.00', // legitimate negative decimal should NOT be quote-escaped
        remaining_credit_amount: '1110.00',
        status: 'PARTIALLY_APPLIED'
      }
    ]);

    const createRes = await request(app)
      .post('/api/v1/exports')
      .set('Authorization', `Bearer ${adminToken}`)
      .set('x-organization-id', orgId)
      .set('Idempotency-Key', 'exp-cn-001')
      .send({
        exportType: 'credit_notes',
        format: 'csv',
        exportName: 'Karnataka Credit Notes Q3'
      });

    expect(createRes.status).toBe(201);
    const jobId = createRes.body.data.id;

    // Idempotent retry
    const retryRes = await request(app)
      .post('/api/v1/exports')
      .set('Authorization', `Bearer ${adminToken}`)
      .set('x-organization-id', orgId)
      .set('Idempotency-Key', 'exp-cn-001')
      .send({ exportType: 'credit_notes', format: 'csv' });
    expect(retryRes.body.data.id).toBe(jobId);

    // Process background job
    await exportService.processExportJob(jobId);

    const statusRes = await request(app)
      .get(`/api/v1/exports/${jobId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('x-organization-id', orgId);
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.status).toBe('COMPLETED');
    expect(statusRes.body.data.checksum).toHaveLength(64);

    // Download CSV
    const dlRes = await request(app)
      .get(`/api/v1/exports/${jobId}/download`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('x-organization-id', orgId);

    expect(dlRes.status).toBe(200);
    expect(dlRes.headers['content-type']).toContain('text/csv');
    expect(dlRes.text).toContain("'=CMD"); // neutralized formula injection!
    expect(dlRes.text).toContain(',-1250.00,'); // legitimate signed decimal preserved!

    const events = await OutboxEvent.findAll({ where: { aggregate_id: jobId } });
    expect(events.some((e) => e.event_type === 'vyapaar.export.completed')).toBe(true);
    expect(events.some((e) => e.event_type === 'vyapaar.export.downloaded')).toBe(true);
  });

  it('EX3: generates valid XLSX (PK zip), PDF (%PDF-1.4), and JSON exports', async () => {
    registerTestSourceProvider('invoices', async () => [
      {
        invoice_number: 'INV-2627-000105',
        customer_name: 'Cauvery Components Pvt Ltd',
        customer_gstin: '29AABCC1111D1Z2',
        issue_date: '2026-11-15',
        due_date: '2026-12-15',
        currency: 'INR',
        subtotal: '10000.00',
        tax_total: '1800.00',
        grand_total: '11800.00',
        credited_amount: '0.00',
        paid_amount: '5000.00',
        balance_due: '6800.00',
        status: 'partially_paid'
      }
    ]);

    for (const format of ['xlsx', 'pdf', 'json']) {
      const createRes = await request(app)
        .post('/api/v1/exports')
        .set('Authorization', `Bearer ${adminToken}`)
        .set('x-organization-id', orgId)
        .send({ exportType: 'invoices', format });
      expect(createRes.status).toBe(201);
      const jobId = createRes.body.data.id;

      await exportService.processExportJob(jobId);

      const dlRes = await request(app)
        .get(`/api/v1/exports/${jobId}/download`)
        .set('Authorization', `Bearer ${adminToken}`)
        .set('x-organization-id', orgId)
        .buffer(true)
        .parse((res, cb) => {
          const chunks = [];
          res.on('data', (c) => chunks.push(c));
          res.on('end', () => cb(null, Buffer.concat(chunks)));
        });
      expect(dlRes.status).toBe(200);

      if (format === 'xlsx') {
        // ZIP magic bytes PK\x03\x04
        expect(dlRes.body[0]).toBe(0x50);
        expect(dlRes.body[1]).toBe(0x4b);
      } else if (format === 'pdf') {
        expect(dlRes.body.toString('utf8')).toContain('%PDF-1.4');
      } else {
        const parsed = JSON.parse(dlRes.body.toString('utf8'));
        expect(parsed.recordCount).toBe(1);
        expect(parsed.records[0].grand_total).toBe('11800.00');
      }
    }
  });

  it('EX4: enforces column-level RBAC redaction (purchase_cost) and rejects unauthorized export types', async () => {
    registerTestSourceProvider('products', async () => [
      {
        sku: 'SHY-PUMP-01',
        name: 'Sahyadri Hydraulic Pump',
        selling_price: '48500.00',
        purchase_cost: '34000.00',
        currency: 'INR',
        status: 'active'
      }
    ]);

    // Caller lacks products.cost.read -> purchase_cost must be stripped even if requested!
    const res = await request(app)
      .post('/api/v1/exports')
      .set('Authorization', `Bearer ${limitedToken}`)
      .set('x-organization-id', orgId)
      .send({
        exportType: 'products',
        format: 'json',
        selectedColumns: ['sku', 'name', 'selling_price', 'purchase_cost', 'non_existent_secret_col']
      });
    expect(res.status).toBe(201);
    expect(res.body.data.selected_columns).toEqual(['sku', 'name', 'selling_price']);

    await exportService.processExportJob(res.body.data.id);
    const dl = await request(app)
      .get(`/api/v1/exports/${res.body.data.id}/download`)
      .set('Authorization', `Bearer ${limitedToken}`)
      .set('x-organization-id', orgId);
    expect(dl.text).not.toContain('34000.00');

    // Unauthorized export type (audit) -> 403 + logs unauthorized attempt
    const unauthRes = await request(app)
      .post('/api/v1/exports')
      .set('Authorization', `Bearer ${limitedToken}`)
      .set('x-organization-id', orgId)
      .send({ exportType: 'audit', format: 'csv' });
    expect(unauthRes.status).toBe(403);
  });

  it('EX5: enforces tenant isolation, requester ownership, cancellation, and file expiration', async () => {
    registerTestSourceProvider('customers', async () => [
      { customer_code: 'CUS-000001', name: 'Malnad Agro Traders', city: 'Shivamogga', state: 'Karnataka' }
    ]);

    const createRes = await request(app)
      .post('/api/v1/exports')
      .set('Authorization', `Bearer ${adminToken}`)
      .set('x-organization-id', orgId)
      .send({ exportType: 'customers', format: 'csv' });
    const jobId = createRes.body.data.id;

    // Cross-tenant access blocked (404)
    const crossRes = await request(app)
      .get(`/api/v1/exports/${jobId}`)
      .set('Authorization', `Bearer ${otherOrgToken}`)
      .set('x-organization-id', otherOrgId);
    expect(crossRes.status).toBe(404);

    // Non-admin user in same org cannot view/download another user's export (403)
    const otherUserRes = await request(app)
      .get(`/api/v1/exports/${jobId}`)
      .set('Authorization', `Bearer ${secondUserToken}`)
      .set('x-organization-id', orgId);
    expect(otherUserRes.status).toBe(403);

    // Complete job and then simulate expiration
    await exportService.processExportJob(jobId);
    await ExportJob.update({ expires_at: new Date(Date.now() - 60000) }, { where: { id: jobId } });

    const expiredDl = await request(app)
      .get(`/api/v1/exports/${jobId}/download`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('x-organization-id', orgId);
    expect(expiredDl.status).toBe(409);
    expect(expiredDl.body.error.message).toContain('expired');

    // Cancellation workflow on queued job
    const queuedRes = await request(app)
      .post('/api/v1/exports')
      .set('Authorization', `Bearer ${adminToken}`)
      .set('x-organization-id', orgId)
      .send({ exportType: 'customers', format: 'json' });
    const cancelRes = await request(app)
      .post(`/api/v1/exports/${queuedRes.body.data.id}/cancel`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('x-organization-id', orgId);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.status).toBe('CANCELLED');
  });
});
