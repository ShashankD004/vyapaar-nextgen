import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { createApp } from '../src/app.js';
import { sequelize } from '../src/config/database.js';
import { config } from '../src/config/env.js';
import { OutboxEvent } from '../src/models/index.js';
import { registerTestInvoice, clearTestInvoices } from '../src/services/invoice-client.service.js';

const app = createApp();

const ALL_CN_PERMS = [
  'credit_notes.read',
  'credit_notes.create',
  'credit_notes.update',
  'credit_notes.submit',
  'credit_notes.approve',
  'credit_notes.issue',
  'credit_notes.apply',
  'credit_notes.void',
  'credit_notes.export',
  'credit_notes.manage_config'
];

function makeToken(userId, orgId, permissions = ALL_CN_PERMS) {
  return jwt.sign(
    {
      sub: userId,
      email: 'kavya.hegde@example.com',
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

describe('Module 17 — Credit Notes Microservice Integration & Financial Integrity Tests', () => {
  const orgId = randomUUID();
  const otherOrgId = randomUUID();
  const creatorId = randomUUID();
  const approverId = randomUUID();
  let creatorToken;
  let approverToken;
  let otherOrgToken;

  const line1Id = randomUUID();
  const line2Id = randomUUID();

  function seedSampleInvoice(overrides = {}) {
    const inv = {
      id: overrides.id || randomUUID(),
      organization_id: overrides.organization_id || orgId,
      invoice_number: overrides.invoice_number || 'INV-2627-000101',
      issue_date: '2026-11-10',
      customer_id: overrides.customer_id || randomUUID(),
      customer_name: 'Namma Industrial Supplies Pvt Ltd',
      customer_gstin: '29AABCN1234F1Z5',
      customer_snapshot: {
        name: 'Namma Industrial Supplies Pvt Ltd',
        gstin: '29AABCN1234F1Z5',
        city: 'Bengaluru',
        state: 'Karnataka'
      },
      supply_type: overrides.supply_type || 'intra_state',
      place_of_supply: 'Karnataka (29)',
      is_tax_inclusive: overrides.is_tax_inclusive ?? false,
      currency: overrides.currency || 'INR',
      status: overrides.status || 'issued',
      grand_total: overrides.grand_total || '23600.00',
      paid_amount: overrides.paid_amount || '0.00',
      balance_due: overrides.balance_due || '23600.00',
      lines: overrides.lines || [
        {
          id: line1Id,
          product_id: randomUUID(),
          sku_snapshot: 'CAUV-SEN-01',
          name_snapshot: 'Cauvery Precision Sensor S1',
          hsn_sac_snapshot: '85176290',
          unit_code_snapshot: 'PCS',
          quantity: '10.0000',
          unit_price: '1000.0000',
          tax_rate: '18.00'
        },
        {
          id: line2Id,
          product_id: randomUUID(),
          sku_snapshot: 'SHY-PUMP-01',
          name_snapshot: 'Sahyadri Hydraulic Valve',
          hsn_sac_snapshot: '84818090',
          unit_code_snapshot: 'PCS',
          quantity: '2.0000',
          unit_price: '5000.0000',
          tax_rate: '18.00'
        }
      ]
    };
    registerTestInvoice(inv);
    return inv;
  }

  beforeAll(async () => {
    await sequelize.sync({ force: true });
    creatorToken = makeToken(creatorId, orgId);
    approverToken = makeToken(approverId, orgId);
    otherOrgToken = makeToken(randomUUID(), otherOrgId);
  });

  beforeEach(async () => {
    await sequelize.sync({ force: true });
    clearTestInvoices();
  });

  afterAll(async () => {
    clearTestInvoices();
    await sequelize.close();
  });

  it('CN1: exposes health, readiness, and OpenAPI 3.0 specification', async () => {
    const [h, r, docs] = await Promise.all([
      request(app).get('/health'),
      request(app).get('/ready'),
      request(app).get('/api/v1/credit-notes/docs/openapi.json')
    ]);
    expect(h.status).toBe(200);
    expect(h.body.service).toBe('credit-note-service');
    expect(r.status).toBe(200);
    expect(r.body.status).toBe('ready');
    expect(docs.status).toBe(200);
    expect(docs.body.openapi).toBe('3.0.3');
  });

  it('CN2: creates draft partial credit note with exact BigInt GST (CGST+SGST) and prevents draft/cross-tenant invoices', async () => {
    const inv = seedSampleInvoice();
    const draftInv = seedSampleInvoice({ status: 'draft', invoice_number: 'DRF-999' });

    // Reject draft invoice
    const badRes = await request(app)
      .post('/api/v1/credit-notes')
      .set('Authorization', `Bearer ${creatorToken}`)
      .set('x-organization-id', orgId)
      .send({
        invoiceId: draftInv.id,
        reasonCode: 'goods_returned',
        lines: [{ originalInvoiceLineId: line1Id, quantity: '2' }]
      });
    expect(badRes.status).toBe(409);

    // Reject cross-tenant invoice
    const crossRes = await request(app)
      .post('/api/v1/credit-notes')
      .set('Authorization', `Bearer ${otherOrgToken}`)
      .set('x-organization-id', otherOrgId)
      .send({
        invoiceId: inv.id,
        reasonCode: 'goods_returned',
        lines: [{ originalInvoiceLineId: line1Id, quantity: '2' }]
      });
    expect(crossRes.status).toBe(404);

    // Create partial credit note for 2 out of 10 units @ 1000.00 + 18% GST = 2360.00
    const res = await request(app)
      .post('/api/v1/credit-notes')
      .set('Authorization', `Bearer ${creatorToken}`)
      .set('x-organization-id', orgId)
      .set('Idempotency-Key', 'idem-cn-001')
      .send({
        invoiceId: inv.id,
        reasonCode: 'goods_returned',
        reasonDescription: '2 damaged sensors returned from Bengaluru warehouse',
        supplierSnapshot: { legalName: 'Cauvery Components Pvt Ltd', gstin: '29AABCC1111D1Z2' },
        lines: [{ originalInvoiceLineId: line1Id, quantity: '2' }]
      });

    expect(res.status).toBe(201);
    const cn = res.body.data;
    expect(cn.status).toBe('DRAFT');
    expect(cn.subtotal).toBe('2000.00');
    expect(cn.tax_amount).toBe('360.00');
    expect(cn.total_amount).toBe('2360.00');
    expect(cn.taxSnapshots).toHaveLength(2);
    expect(cn.taxSnapshots.map((t) => `${t.tax_component}:${t.tax_amount}`).sort()).toEqual([
      'CGST:180.00',
      'SGST:180.00'
    ]);

    // Idempotent retry returns same credit note
    const retryRes = await request(app)
      .post('/api/v1/credit-notes')
      .set('Authorization', `Bearer ${creatorToken}`)
      .set('x-organization-id', orgId)
      .set('Idempotency-Key', 'idem-cn-001')
      .send({
        invoiceId: inv.id,
        reasonCode: 'goods_returned',
        lines: [{ originalInvoiceLineId: line1Id, quantity: '2' }]
      });
    expect(retryRes.status).toBe(201);
    expect(retryRes.body.data.id).toBe(cn.id);
  });

  it('CN3: supports inter-state IGST and tax-inclusive exact decimal calculation', async () => {
    const interInv = seedSampleInvoice({
      supply_type: 'inter_state',
      is_tax_inclusive: true,
      grand_total: '11800.00',
      balance_due: '11800.00',
      lines: [
        {
          id: line1Id,
          sku_snapshot: 'MLN-COF-01',
          name_snapshot: 'Malnad Arabica Export Lot',
          quantity: '10.0000',
          unit_price: '1180.0000',
          tax_rate: '18.00'
        }
      ]
    });

    const res = await request(app)
      .post('/api/v1/credit-notes')
      .set('Authorization', `Bearer ${creatorToken}`)
      .set('x-organization-id', orgId)
      .send({
        invoiceId: interInv.id,
        reasonCode: 'pricing_error',
        lines: [{ originalInvoiceLineId: line1Id, quantity: '5' }]
      });

    expect(res.status).toBe(201);
    // 5 * 1180 = 5900.00 inclusive -> taxable = 5000.00, IGST = 900.00
    expect(res.body.data.taxable_amount).toBe('5000.00');
    expect(res.body.data.tax_amount).toBe('900.00');
    expect(res.body.data.total_amount).toBe('5900.00');
    expect(res.body.data.taxSnapshots).toHaveLength(1);
    expect(res.body.data.taxSnapshots[0].tax_component).toBe('IGST');
  });

  it('CN4: prevents over-crediting at line-quantity and invoice-total levels', async () => {
    const inv = seedSampleInvoice();

    // First credit note: 8 units of line 1
    const res1 = await request(app)
      .post('/api/v1/credit-notes')
      .set('Authorization', `Bearer ${creatorToken}`)
      .set('x-organization-id', orgId)
      .send({
        invoiceId: inv.id,
        reasonCode: 'goods_returned',
        lines: [{ originalInvoiceLineId: line1Id, quantity: '8' }]
      });
    expect(res1.status).toBe(201);

    // Attempt second credit note for 3 units of line 1 (8 + 3 = 11 > 10) -> 409
    const overQtyRes = await request(app)
      .post('/api/v1/credit-notes')
      .set('Authorization', `Bearer ${creatorToken}`)
      .set('x-organization-id', orgId)
      .send({
        invoiceId: inv.id,
        reasonCode: 'goods_returned',
        lines: [{ originalInvoiceLineId: line1Id, quantity: '3' }]
      });
    expect(overQtyRes.status).toBe(409);
    expect(overQtyRes.body.error.message).toContain('Over-credit prevented');

    // Attempt unlinked manual line exceeding remaining invoice total -> 409
    const overTotalRes = await request(app)
      .post('/api/v1/credit-notes')
      .set('Authorization', `Bearer ${creatorToken}`)
      .set('x-organization-id', orgId)
      .send({
        invoiceId: inv.id,
        reasonCode: 'commercial_adjustment',
        lines: [{ productNameSnapshot: 'Extra Credit', quantity: '1', unitPrice: '20000', taxRate: '0' }]
      });
    expect(overTotalRes.status).toBe(409);
    expect(overTotalRes.body.error.message).toContain('Over-credit prevented');
  });

  it('CN5: enforces approval threshold, dual control (no self-approval), rejection, issuance, PDF & application', async () => {
    const inv = seedSampleInvoice();

    // Create credit note > 10,000.00 threshold (2 units of line 2 @ 5000 + 18% GST = 11800.00)
    const createRes = await request(app)
      .post('/api/v1/credit-notes')
      .set('Authorization', `Bearer ${creatorToken}`)
      .set('x-organization-id', orgId)
      .send({
        invoiceId: inv.id,
        reasonCode: 'service_cancelled',
        lines: [{ originalInvoiceLineId: line2Id, quantity: '2' }]
      });
    expect(createRes.status).toBe(201);
    const cnId = createRes.body.data.id;

    // Direct issue of high-value draft is blocked
    const directIssueRes = await request(app)
      .post(`/api/v1/credit-notes/${cnId}/issue`)
      .set('Authorization', `Bearer ${creatorToken}`)
      .set('x-organization-id', orgId);
    expect(directIssueRes.status).toBe(409);

    // Submit -> PENDING_APPROVAL
    const subRes = await request(app)
      .post(`/api/v1/credit-notes/${cnId}/submit`)
      .set('Authorization', `Bearer ${creatorToken}`)
      .set('x-organization-id', orgId);
    expect(subRes.status).toBe(200);
    expect(subRes.body.data.status).toBe('PENDING_APPROVAL');

    // Self-approval blocked (403)
    const selfAppRes = await request(app)
      .post(`/api/v1/credit-notes/${cnId}/approve`)
      .set('Authorization', `Bearer ${creatorToken}`)
      .set('x-organization-id', orgId);
    expect(selfAppRes.status).toBe(403);

    // Approver rejects -> back to DRAFT
    const rejRes = await request(app)
      .post(`/api/v1/credit-notes/${cnId}/reject`)
      .set('Authorization', `Bearer ${approverToken}`)
      .set('x-organization-id', orgId)
      .send({ reason: 'Please attach customer return note' });
    expect(rejRes.status).toBe(200);
    expect(rejRes.body.data.status).toBe('DRAFT');

    // Creator updates draft & re-submits
    const patchRes = await request(app)
      .patch(`/api/v1/credit-notes/${cnId}`)
      .set('Authorization', `Bearer ${creatorToken}`)
      .set('x-organization-id', orgId)
      .send({ reasonDescription: 'Attached return note RN-442' });
    expect(patchRes.status).toBe(200);

    await request(app)
      .post(`/api/v1/credit-notes/${cnId}/submit`)
      .set('Authorization', `Bearer ${creatorToken}`)
      .set('x-organization-id', orgId);

    // Approver approves
    const appRes = await request(app)
      .post(`/api/v1/credit-notes/${cnId}/approve`)
      .set('Authorization', `Bearer ${approverToken}`)
      .set('x-organization-id', orgId);
    expect(appRes.status).toBe(200);
    expect(appRes.body.data.status).toBe('APPROVED');

    // Issue -> assigns sequential number, immutable from edits
    const issueRes = await request(app)
      .post(`/api/v1/credit-notes/${cnId}/issue`)
      .set('Authorization', `Bearer ${approverToken}`)
      .set('x-organization-id', orgId);
    expect(issueRes.status).toBe(200);
    expect(issueRes.body.data.status).toBe('ISSUED');
    expect(issueRes.body.data.credit_note_number).toMatch(/^CN-FY\d{4}-000001$/);

    // Editing issued record is blocked
    const editIssuedRes = await request(app)
      .patch(`/api/v1/credit-notes/${cnId}`)
      .set('Authorization', `Bearer ${creatorToken}`)
      .set('x-organization-id', orgId)
      .send({ reasonDescription: 'Tamper attempt' });
    expect(editIssuedRes.status).toBe(409);

    // PDF download returns valid PDF 1.4
    const pdfRes = await request(app)
      .get(`/api/v1/credit-notes/${cnId}/pdf`)
      .set('Authorization', `Bearer ${creatorToken}`)
      .set('x-organization-id', orgId);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect(pdfRes.body.toString('utf8')).toContain('%PDF-1.4');

    // Partial apply (5000.00) -> PARTIALLY_APPLIED
    const apply1 = await request(app)
      .post(`/api/v1/credit-notes/${cnId}/apply`)
      .set('Authorization', `Bearer ${approverToken}`)
      .set('x-organization-id', orgId)
      .set('Idempotency-Key', 'app-1')
      .send({ amount: '5000.00', notes: 'Partial offset' });
    expect(apply1.status).toBe(200);
    expect(apply1.body.data.status).toBe('PARTIALLY_APPLIED');
    expect(apply1.body.data.applied_amount).toBe('5000.00');
    expect(apply1.body.data.remaining_credit_amount).toBe('6800.00');

    // Voiding partially applied credit note is blocked
    const voidBlocked = await request(app)
      .post(`/api/v1/credit-notes/${cnId}/void`)
      .set('Authorization', `Bearer ${approverToken}`)
      .set('x-organization-id', orgId)
      .send({ reason: 'Should fail' });
    expect(voidBlocked.status).toBe(409);

    // Apply remainder (6800.00) -> FULLY_APPLIED
    const apply2 = await request(app)
      .post(`/api/v1/credit-notes/${cnId}/apply`)
      .set('Authorization', `Bearer ${approverToken}`)
      .set('x-organization-id', orgId)
      .send({ amount: '6800.00' });
    expect(apply2.status).toBe(200);
    expect(apply2.body.data.status).toBe('FULLY_APPLIED');
    expect(apply2.body.data.remaining_credit_amount).toBe('0.00');

    // Outbox recorded credit_note.applied events for Invoices Service
    const outbox = await OutboxEvent.findAll({ where: { aggregate_id: cnId } });
    expect(outbox.some((e) => e.event_type === 'vyapaar.credit_note.applied')).toBe(true);
  });

  it('CN6: prevents applying credit note when invoice is already paid (payment/refund boundary)', async () => {
    const paidInv = seedSampleInvoice({
      status: 'paid',
      grand_total: '11800.00',
      paid_amount: '11800.00',
      balance_due: '0.00'
    });

    const createRes = await request(app)
      .post('/api/v1/credit-notes')
      .set('Authorization', `Bearer ${creatorToken}`)
      .set('x-organization-id', orgId)
      .send({
        invoiceId: paidInv.id,
        reasonCode: 'post_sale_discount',
        lines: [{ originalInvoiceLineId: line1Id, quantity: '2' }]
      });
    const cnId = createRes.body.data.id;

    await request(app)
      .post(`/api/v1/credit-notes/${cnId}/issue`)
      .set('Authorization', `Bearer ${creatorToken}`)
      .set('x-organization-id', orgId);

    // Applying to paid invoice with 0.00 balance_due must fail & direct to Payments refund workflow
    const applyRes = await request(app)
      .post(`/api/v1/credit-notes/${cnId}/apply`)
      .set('Authorization', `Bearer ${creatorToken}`)
      .set('x-organization-id', orgId)
      .send({});
    expect(applyRes.status).toBe(409);
    expect(applyRes.body.error.message).toContain('Payments Service');
  });

  it('CN7: generates collision-free sequential numbers under concurrent issuance and enforces RBAC', async () => {
    const inv = seedSampleInvoice({ grand_total: '500000.00', balance_due: '500000.00' });

    const drafts = await Promise.all(
      [1, 2, 3].map((i) =>
        request(app)
          .post('/api/v1/credit-notes')
          .set('Authorization', `Bearer ${creatorToken}`)
          .set('x-organization-id', orgId)
          .send({
            invoiceId: inv.id,
            reasonCode: 'pricing_error',
            lines: [{ productNameSnapshot: `Adj ${i}`, quantity: '1', unitPrice: '1000', taxRate: '0' }]
          })
      )
    );

    const issued = await Promise.all(
      drafts.map((d) =>
        request(app)
          .post(`/api/v1/credit-notes/${d.body.data.id}/issue`)
          .set('Authorization', `Bearer ${creatorToken}`)
          .set('x-organization-id', orgId)
      )
    );

    const numbers = issued.map((r) => r.body.data.credit_note_number);
    expect(new Set(numbers).size).toBe(3);

    // RBAC: viewer cannot create or void
    const viewerToken = makeToken(randomUUID(), orgId, ['credit_notes.read']);
    const forbiddenRes = await request(app)
      .post('/api/v1/credit-notes')
      .set('Authorization', `Bearer ${viewerToken}`)
      .set('x-organization-id', orgId)
      .send({
        invoiceId: inv.id,
        reasonCode: 'pricing_error',
        lines: [{ productNameSnapshot: 'X', quantity: '1', unitPrice: '100', taxRate: '0' }]
      });
    expect(forbiddenRes.status).toBe(403);
  });
});
