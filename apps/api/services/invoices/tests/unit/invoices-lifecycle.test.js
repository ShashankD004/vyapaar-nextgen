import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { createApp } from '../../src/app.js';
import { sequelize } from '../../src/config/database.js';
import { Invoice } from '../../src/models/index.js';
import { createTestToken } from '../helpers/test-setup.js';

const app = createApp();

describe('Invoices Service - Lifecycle, Exact Decimals & GST Snapshot Tests', () => {
  const orgId = randomUUID();
  const userId = randomUUID();
  const customerId = randomUUID();
  let token;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
    token = createTestToken({ id: userId });
  });

  beforeEach(async () => {
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it('I1: creates invoice draft with exact BigInt decimal math, line & header discounts, and CGST/SGST snapshots', async () => {
    const res = await request(app)
      .post('/api/v1/invoices')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        customerId,
        customerSnapshot: {
          customer_code: 'CUS-000010',
          customer_name: 'ABC Distributors Pvt Ltd',
          gstin: '29ABCDE1234F1Z5'
        },
        supplyType: 'intra_state',
        placeOfSupply: 'Karnataka',
        issueDate: '2026-11-01',
        dueDate: '2026-12-01',
        currency: 'INR',
        lines: [
          {
            sku: 'PRD-000001',
            name: 'Enterprise Router X1',
            hsnSacCode: '85176290',
            unitCode: 'PCS',
            quantity: '2.5',
            unitPrice: '1000.00',
            discountType: 'percentage',
            discountValue: '10.00',
            taxRate: '18.00'
          },
          {
            sku: 'PRD-000002',
            name: 'Installation Fee',
            hsnSacCode: '998313',
            unitCode: 'SRV',
            quantity: '1',
            unitPrice: '500.33',
            taxRate: '18.00'
          }
        ]
      });

    expect(res.status).toBe(201);
    const inv = res.body.data;
    expect(inv.status).toBe('draft');
    expect(inv.invoice_number).toBeNull();
    expect(inv.balance_due).toBe('0.00'); // Drafts are not yet receivables
    // Line 1: 2.5 * 1000 = 2500.00, 10% disc = 250.00 -> taxable = 2250.00, 18% = 405.00, total = 2655.00
    // Line 2: 1 * 500.33 = 500.33, 18% = 90.0594 -> 90.06, total = 590.39
    expect(inv.subtotal).toBe('3000.33');
    expect(inv.discount_total).toBe('250.00');
    expect(inv.taxable_amount).toBe('2750.33');
    expect(inv.tax_total).toBe('495.06');
    expect(inv.grand_total).toBe('3245.39');
    expect(inv.taxSnapshots).toHaveLength(2);
    const comps = inv.taxSnapshots.map((t) => t.tax_component).sort();
    expect(comps).toEqual(['CGST', 'SGST']);
  });

  it('I2: updates draft cleanly, issues with sequential INV-000001 number, and enforces immutability once issued', async () => {
    const draftRes = await request(app)
      .post('/api/v1/invoices')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        customerId,
        customerSnapshot: { customer_name: 'Delta Trading Co' },
        supplyType: 'inter_state',
        lines: [{ name: 'Consulting Hours', quantity: 10, unitPrice: 1500, taxRate: 18 }]
      });
    const invId = draftRes.body.data.id;

    // Edit draft
    const editRes = await request(app)
      .patch(`/api/v1/invoices/${invId}`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        poNumber: 'PO-9981',
        lines: [{ name: 'Consulting Hours', quantity: 12, unitPrice: 1500, taxRate: 18 }]
      });
    expect(editRes.status).toBe(200);
    expect(editRes.body.data.po_number).toBe('PO-9981');
    expect(editRes.body.data.grand_total).toBe('21240.00');
    expect(editRes.body.data.taxSnapshots[0].tax_component).toBe('IGST');

    // Issue invoice
    const issueRes = await request(app)
      .post(`/api/v1/invoices/${invId}/issue`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(issueRes.status).toBe(200);
    expect(issueRes.body.data.status).toBe('issued');
    expect(issueRes.body.data.invoice_number).toBe('INV-000001');
    expect(issueRes.body.data.balance_due).toBe('21240.00');

    // Editing issued invoice MUST fail (immutability invariant)
    const blockEdit = await request(app)
      .patch(`/api/v1/invoices/${invId}`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({ poNumber: 'TAMPER' });
    expect(blockEdit.status).toBe(409);

    // Revision draft workflow succeeds
    const revRes = await request(app)
      .post(`/api/v1/invoices/${invId}/revise`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(revRes.status).toBe(201);
    expect(revRes.body.data.status).toBe('draft');
    expect(revRes.body.data.revised_from_invoice_id).toBe(invId);
  });

  it('I3: voids unpaid invoice safely, blocks voiding partially paid invoices, renders valid PDF, and computes stats accurately', async () => {
    const create1 = await request(app)
      .post('/api/v1/invoices')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        customerId,
        customerSnapshot: { customer_name: 'Beta Logistics' },
        issueDate: '2020-01-01',
        dueDate: '2020-01-15',
        lines: [{ name: 'Freight', quantity: 1, unitPrice: 1000, taxRate: 18 }]
      });
    const inv1Id = create1.body.data.id;
    await request(app)
      .post(`/api/v1/invoices/${inv1Id}/issue`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);

    // Download PDF
    const pdfRes = await request(app)
      .get(`/api/v1/invoices/${inv1Id}/pdf`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect(pdfRes.body.toString('utf8')).toContain('%PDF-1.4');
    expect(pdfRes.body.toString('utf8')).toContain('INV-000001');

    // Stats show 1 issued & overdue
    const statsRes = await request(app)
      .get('/api/v1/invoices/stats')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.issuedCount).toBe(1);
    expect(statsRes.body.data.overdueCount).toBe(1);
    expect(statsRes.body.data.totalOutstanding).toBe('1180.00');

    // Simulate partial payment on inv1 -> voiding MUST be rejected
    await Invoice.update({ paid_amount: '500.00', balance_due: '680.00', status: 'partially_paid' }, { where: { id: inv1Id } });
    const blockedVoid = await request(app)
      .post(`/api/v1/invoices/${inv1Id}/void`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({ reason: 'Customer cancelled' });
    expect(blockedVoid.status).toBe(409);

    // Create & void clean draft
    const create2 = await request(app)
      .post('/api/v1/invoices')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        customerId,
        customerSnapshot: { customer_name: 'Gamma Corp' },
        lines: [{ name: 'License', quantity: 1, unitPrice: 500, taxRate: 0 }]
      });
    const inv2Id = create2.body.data.id;

    const voidOk = await request(app)
      .post(`/api/v1/invoices/${inv2Id}/void`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({ reason: 'Entered duplicate draft' });
    expect(voidOk.status).toBe(200);
    expect(voidOk.body.data.status).toBe('voided');
    expect(voidOk.body.data.balance_due).toBe('0.00');
  });

  it('I4: supports JPY/KWD currency precision, PUT update, preview, history, summary, search, numbering config, and draft-only delete', async () => {
    // 1. Custom numbering config
    const cfgGet = await request(app)
      .get('/api/v1/invoices/numbering-config')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(cfgGet.status).toBe(200);
    expect(cfgGet.body.data.numbering_format).toBe('{PREFIX}-{SEQ}');

    const cfgPut = await request(app)
      .put('/api/v1/invoices/numbering-config')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        prefix: 'TAX',
        numberingFormat: '{PREFIX}/{FY}/{SEQ}',
        paddingLength: 4,
        financialYear: '2026-27',
        resetPolicy: 'financial_year'
      });
    expect(cfgPut.status).toBe(200);
    expect(cfgPut.body.data.next_number_preview).toBe('TAX/2026-27/0001');

    // 2. Zero-decimal currency (JPY) and Three-decimal currency (KWD)
    const jpyDraft = await request(app)
      .post('/api/v1/invoices')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        customerId,
        currency: 'JPY',
        customerSnapshot: { customer_name: 'Tokyo Client' },
        lines: [{ name: 'Server Node', quantity: 2, unitPrice: '1000', taxRate: '10' }]
      });
    expect(jpyDraft.status).toBe(201);
    expect(jpyDraft.body.data.subtotal).toBe('2000');
    expect(jpyDraft.body.data.tax_total).toBe('200');
    expect(jpyDraft.body.data.grand_total).toBe('2200');

    // PUT draft update & preview & history
    const putDraft = await request(app)
      .put(`/api/v1/invoices/${jpyDraft.body.data.id}`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({ notes: 'Updated via PUT' });
    expect(putDraft.status).toBe(200);
    expect(putDraft.body.data.notes).toBe('Updated via PUT');

    const previewRes = await request(app)
      .get(`/api/v1/invoices/${jpyDraft.body.data.id}/preview`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(previewRes.status).toBe(200);
    expect(previewRes.body.data.previewMode).toBe(true);

    // Issue with custom numbering format
    const issuedJpy = await request(app)
      .post(`/api/v1/invoices/${jpyDraft.body.data.id}/issue`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(issuedJpy.status).toBe(200);
    expect(issuedJpy.body.data.invoice_number).toBe('TAX/2026-27/0001');

    // Issued invoice CANNOT be deleted via DELETE
    const delIssued = await request(app)
      .delete(`/api/v1/invoices/${jpyDraft.body.data.id}`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(delIssued.status).toBe(409);

    // Paid invoice past due_date MUST NOT be overdue
    await Invoice.update(
      { paid_amount: '2200', balance_due: '0', status: 'paid', due_date: '2020-01-01' },
      { where: { id: jpyDraft.body.data.id } }
    );
    const readPaid = await request(app)
      .get(`/api/v1/invoices/${jpyDraft.body.data.id}`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(readPaid.body.data.is_overdue).toBe(false);

    // History, Summary & Search endpoints
    const histRes = await request(app)
      .get(`/api/v1/invoices/${jpyDraft.body.data.id}/history`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(histRes.status).toBe(200);
    expect(histRes.body.data.statusHistory.length).toBeGreaterThanOrEqual(2);

    const kwdDraft = await request(app)
      .post('/api/v1/invoices')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        customerId,
        currency: 'KWD',
        customerSnapshot: { customer_name: 'Kuwait Client' },
        lines: [{ name: 'Audit', quantity: 1, unitPrice: '100.125', taxRate: '0' }]
      });
    expect(kwdDraft.status).toBe(201);
    expect(kwdDraft.body.data.grand_total).toBe('100.125');

    // Summary & search by currency
    const summaryRes = await request(app)
      .get('/api/v1/invoices/summary')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.data.totalInvoices).toBe(2);

    const searchRes = await request(app)
      .get('/api/v1/invoices/search?currency=KWD')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.length).toBe(1);

    // Draft deletion succeeds and leaves zero record
    const delDraft = await request(app)
      .delete(`/api/v1/invoices/${kwdDraft.body.data.id}`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(delDraft.status).toBe(200);
    expect(delDraft.body.data.deleted).toBe(true);
  });
});
