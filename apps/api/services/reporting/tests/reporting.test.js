import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { sequelize } from '../src/config/database.js';
import { config } from '../src/config/env.js';
import { OutboxEvent, ReportSchedule } from '../src/models/index.js';
import { reportService } from '../src/services/report.service.js';
import { registerTestSourceData, clearTestSourceData } from '../src/services/source-adapter.service.js';

const app = createApp();

const ALL_REPORT_PERMS = [
  'reports.read',
  'reports.run',
  'reports.manage_definitions',
  'reports.schedule',
  'reports.manage_schedules',
  'reports.download',
  'reports.export',
  'invoices.read',
  'payments.read',
  'credit_notes.read',
  'collections.read',
  'reconciliation.read',
  'customers.read',
  'products.read',
  'audit.read'
];

function makeToken(userId, orgId, permissions = ALL_REPORT_PERMS) {
  return jwt.sign(
    { sub: userId, email: 'sahana.murthy@example.com', role: 'finance_manager', organizationId: orgId, permissions },
    config.jwt.secret,
    { algorithm: 'HS256', issuer: config.jwt.issuer, audience: config.jwt.audience, expiresIn: '1h' }
  );
}

describe('Module 19 — Reporting Microservice Financial Accuracy, Formats & Scheduling Tests', () => {
  const orgId = randomUUID();
  const otherOrgId = randomUUID();
  const userId = randomUUID();
  let token;
  let otherOrgToken;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
    token = makeToken(userId, orgId, ALL_REPORT_PERMS);
    otherOrgToken = makeToken(randomUUID(), otherOrgId, ALL_REPORT_PERMS);
  });

  beforeEach(async () => {
    await sequelize.sync({ force: true });
    clearTestSourceData();
  });

  afterAll(async () => {
    clearTestSourceData();
    await sequelize.close();
    await fs.rm(path.resolve(config.storage.dir), { recursive: true, force: true }).catch(() => {});
  });

  it('RP1: exposes health, readiness, OpenAPI, categories, and 14 system report definitions', async () => {
    const [h, r, docs, cats, catList] = await Promise.all([
      request(app).get('/health'),
      request(app).get('/ready'),
      request(app).get('/api/v1/reports/docs/openapi.json'),
      request(app).get('/api/v1/reports/categories').set('Authorization', `Bearer ${token}`).set('x-organization-id', orgId),
      request(app).get('/api/v1/reports').set('Authorization', `Bearer ${token}`).set('x-organization-id', orgId)
    ]);
    expect(h.status).toBe(200);
    expect(r.status).toBe(200);
    expect(docs.body.openapi).toBe('3.0.3');
    expect(cats.body.data).toContain('financial');
    expect(catList.body.data.length).toBeGreaterThanOrEqual(14);
  });

  it('RP2: computes currency-grouped AR Summary and 6-bucket AR Ageing with exact BigInt decimal math', async () => {
    registerTestSourceData('invoices', orgId, [
      {
        id: randomUUID(),
        invoice_number: 'INV-2627-001',
        customer_name: 'Namma Industrial Supplies',
        issue_date: '2026-10-01',
        due_date: '2026-10-15', // 43 days overdue as of 2026-11-27 -> 31-60 bucket
        currency: 'INR',
        grand_total: '11800.00',
        paid_amount: '5000.00',
        credited_amount: '1800.00',
        balance_due: '5000.00',
        status: 'partially_paid'
      },
      {
        id: randomUUID(),
        invoice_number: 'INV-2627-002',
        customer_name: 'Cauvery Components',
        issue_date: '2026-11-20',
        due_date: '2026-12-20', // not due
        currency: 'INR',
        grand_total: '20000.00',
        paid_amount: '0.00',
        credited_amount: '0.00',
        balance_due: '20000.00',
        status: 'issued'
      },
      {
        id: randomUUID(),
        invoice_number: 'INV-USD-001',
        customer_name: 'Bengaluru Global Tech',
        issue_date: '2026-07-01',
        due_date: '2026-07-15', // > 120 days overdue
        currency: 'USD',
        grand_total: '1500.00',
        paid_amount: '0.00',
        credited_amount: '0.00',
        balance_due: '1500.00',
        status: 'overdue'
      }
    ]);

    const sumRes = await request(app)
      .post('/api/v1/reports/ar_summary/run')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({ format: 'json', executionMode: 'live' });

    expect(sumRes.status).toBe(201);
    const inrRow = sumRes.body.data.result_rows.find((r) => r.currency === 'INR');
    const usdRow = sumRes.body.data.result_rows.find((r) => r.currency === 'USD');
    expect(inrRow.grand_total).toBe('31800.00');
    expect(inrRow.outstanding_amount).toBe('25000.00');
    expect(usdRow.outstanding_amount).toBe('1500.00');

    const ageRes = await request(app)
      .post('/api/v1/reports/ar_ageing/run')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({ format: 'json', timezone: 'Asia/Kolkata', filters: { asOfDate: '2026-11-27' } });

    expect(ageRes.status).toBe(201);
    const inrAge = ageRes.body.data.result_rows.find((r) => r.currency === 'INR');
    const usdAge = ageRes.body.data.result_rows.find((r) => r.currency === 'USD');
    expect(inrAge.not_due).toBe('20000.00');
    expect(inrAge.bucket_31_60).toBe('5000.00');
    expect(usdAge.bucket_over_120).toBe('1500.00');
  });

  it('RP3: generates downloadable CSV, XLSX, and PDF reports and enforces RBAC & tenant isolation', async () => {
    registerTestSourceData('credit-notes', orgId, [
      {
        credit_note_number: 'CN-FY2627-000001',
        invoice_number_snapshot: 'INV-2627-001',
        customer_name: 'Sahyadri Engineering',
        issue_date: '2026-11-18',
        reason_code: 'goods_returned',
        currency: 'INR',
        total_amount: '1800.00',
        applied_amount: '1800.00',
        remaining_credit_amount: '0.00',
        status: 'FULLY_APPLIED'
      }
    ]);

    for (const fmt of ['csv', 'xlsx', 'pdf']) {
      const runRes = await request(app)
        .post('/api/v1/reports/credit_notes_register/run')
        .set('Authorization', `Bearer ${token}`)
        .set('x-organization-id', orgId)
        .send({ format: fmt });
      expect(runRes.status).toBe(201);
      const execId = runRes.body.data.id;

      // Cross-tenant access blocked
      const crossRes = await request(app)
        .get(`/api/v1/reports/executions/${execId}`)
        .set('Authorization', `Bearer ${otherOrgToken}`)
        .set('x-organization-id', otherOrgId);
      expect(crossRes.status).toBe(404);

      const dlRes = await request(app)
        .get(`/api/v1/reports/executions/${execId}/download`)
        .set('Authorization', `Bearer ${token}`)
        .set('x-organization-id', orgId)
        .buffer(true)
        .parse((res, cb) => {
          const chunks = [];
          res.on('data', (c) => chunks.push(c));
          res.on('end', () => cb(null, Buffer.concat(chunks)));
        });
      expect(dlRes.status).toBe(200);
      if (fmt === 'csv') expect(dlRes.body.toString('utf8')).toContain('CN-FY2627-000001');
      if (fmt === 'xlsx') expect(dlRes.body[0]).toBe(0x50);
      if (fmt === 'pdf') expect(dlRes.body.toString('utf8')).toContain('%PDF-1.4');
    }

    // RBAC: missing invoices.read blocks ar_summary
    const limitedToken = makeToken(userId, orgId, ['reports.read', 'reports.run']);
    const deniedRes = await request(app)
      .post('/api/v1/reports/ar_summary/run')
      .set('Authorization', `Bearer ${limitedToken}`)
      .set('x-organization-id', orgId)
      .send({ format: 'json' });
    expect(deniedRes.status).toBe(403);
  });

  it('RP4: creates timezone-aware scheduled reports and revalidates recipient permissions on execution', async () => {
    registerTestSourceData('invoices', orgId, []);

    const schedRes = await request(app)
      .post('/api/v1/reports/schedules')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        reportCode: 'ar_summary',
        name: 'Daily Morning AR Summary (IST)',
        frequency: 'daily',
        runTime: '09:00',
        timezone: 'Asia/Kolkata',
        format: 'pdf',
        recipientUserIds: [userId]
      });
    expect(schedRes.status).toBe(201);
    const schedId = schedRes.body.data.id;

    // Make schedule due now
    await ReportSchedule.update({ next_run_at: new Date(Date.now() - 1000) }, { where: { id: schedId } });

    const ran = await reportService.processDueSchedules(orgId, {
      recipientPermissionVerifier: async () => true
    });
    expect(ran).toHaveLength(1);

    const outbox = await OutboxEvent.findAll({ where: { aggregate_id: schedId } });
    expect(outbox.some((e) => e.event_type === 'vyapaar.report.schedule_executed')).toBe(true);
  });
});
