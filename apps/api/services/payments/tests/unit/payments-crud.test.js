import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { sequelize } from '../../src/config/database.js';
import { config } from '../../src/config/env.js';
import { upstreamClientService } from '../../src/services/upstream-client.service.js';
import { PAYMENT_STATUSES, ALLOCATION_STATUSES } from '../../src/constants/payment.constants.js';

describe('Payments Microservice — CRUD, Exact Decimals, Allocations & Reversals', () => {
  let app;
  const orgId = crypto.randomUUID();
  const userId = crypto.randomUUID();
  const customerId = crypto.randomUUID();
  let authToken;

  beforeAll(async () => {
    app = createApp();
    await sequelize.sync({ force: true });

    authToken = jwt.sign(
      {
        sub: userId,
        email: 'finance@vyapaar.test',
        role: 'business_owner',
        organizationId: orgId,
        permissions: [
          'payments.read',
          'payments.create',
          'payments.record',
          'payments.allocate',
          'payments.reverse',
          'payments.refund',
          'payments.export',
          'payments.view_customer_history'
        ]
      },
      config.jwt.secret,
      {
        algorithm: 'HS256',
        issuer: config.jwt.issuer,
        audience: config.jwt.audience,
        expiresIn: '1h'
      }
    );
  });

  beforeEach(() => {
    upstreamClientService.clearMocks();
    upstreamClientService.setMockCustomer(customerId, {
      id: customerId,
      organization_id: orgId,
      name: 'Acme Global Logistics Pvt Ltd',
      status: 'active'
    });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it('P1: records a valid payment with sequential PAY-000001 reference', async () => {
    const res = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        customerId,
        amount: '15000.50',
        currency: 'INR',
        paymentMethod: 'bank_transfer',
        paymentDate: '2026-11-20',
        externalReference: 'UTR-99887766',
        bankReference: 'HDFC-TXN-1234',
        notes: 'Advance against November deliveries'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.payment_reference).toBe('PAY-000001');
    expect(res.body.data.amount).toBe('15000.50');
    expect(res.body.data.allocated_amount).toBe('0.00');
    expect(res.body.data.payment_status).toBe(PAYMENT_STATUSES.UNALLOCATED);
    expect(res.body.data.customer_name_snapshot).toBe('Acme Global Logistics Pvt Ltd');
  });

  it('P2: guarantees idempotency — returns existing payment on repeated submission', async () => {
    const idempotencyKey = 'idem-pay-key-1001';

    const res1 = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .set('Idempotency-Key', idempotencyKey)
      .send({
        customerId,
        amount: '2500.00',
        currency: 'INR',
        paymentMethod: 'upi',
        externalReference: 'UPI-771122'
      });

    expect(res1.status).toBe(201);
    const payId = res1.body.data.id;
    const ref = res1.body.data.payment_reference;

    const res2 = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .set('Idempotency-Key', idempotencyKey)
      .send({
        customerId,
        amount: '2500.00',
        currency: 'INR',
        paymentMethod: 'upi',
        externalReference: 'UPI-771122'
      });

    expect(res2.status).toBe(201);
    expect(res2.body.data.id).toBe(payId);
    expect(res2.body.data.payment_reference).toBe(ref);
  });

  it('P3: enforces ISO-4217 minor precision formatting (JPY zero decimals, KWD three decimals)', async () => {
    // JPY: zero decimals
    const resJpy = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        customerId,
        amount: '50000.45', // should round to integer
        currency: 'JPY',
        paymentMethod: 'bank_transfer'
      });

    expect(resJpy.status).toBe(201);
    expect(resJpy.body.data.amount).toBe('50000');
    expect(resJpy.body.data.currency).toBe('JPY');

    // KWD: 3 decimals
    const resKwd = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        customerId,
        amount: '120.5', // should pad to 3 decimals
        currency: 'KWD',
        paymentMethod: 'bank_transfer'
      });

    expect(resKwd.status).toBe(201);
    expect(resKwd.body.data.amount).toBe('120.500');
    expect(resKwd.body.data.currency).toBe('KWD');
  });

  it('P4: allocates payment across multiple invoices, updates balances, and handles partial allocations', async () => {
    const inv1Id = crypto.randomUUID();
    const inv2Id = crypto.randomUUID();

    upstreamClientService.setMockInvoice(inv1Id, {
      id: inv1Id,
      organization_id: orgId,
      invoice_number: 'INV-000010',
      grand_total: '10000.00',
      paid_amount: '0.00',
      balance_due: '10000.00',
      currency: 'INR',
      status: 'issued'
    });

    upstreamClientService.setMockInvoice(inv2Id, {
      id: inv2Id,
      organization_id: orgId,
      invoice_number: 'INV-000011',
      grand_total: '8000.00',
      paid_amount: '0.00',
      balance_due: '8000.00',
      currency: 'INR',
      status: 'issued'
    });

    // Record payment of 15,000 INR
    const payRes = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        customerId,
        amount: '15000.00',
        currency: 'INR',
        paymentMethod: 'bank_transfer'
      });

    const paymentId = payRes.body.data.id;

    // Allocate 10,000 to Inv1 (fully settled) and 4,000 to Inv2 (partially settled)
    const allocRes = await request(app)
      .post(`/api/v1/payments/${paymentId}/allocations`)
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        allocations: [
          { invoiceId: inv1Id, amount: '10000.00' },
          { invoiceId: inv2Id, amount: '4000.00' }
        ]
      });

    expect(allocRes.status).toBe(200);
    expect(allocRes.body.data.allocated_amount).toBe('14000.00');
    expect(allocRes.body.data.payment_status).toBe(PAYMENT_STATUSES.PARTIALLY_ALLOCATED);
    expect(allocRes.body.data.allocations.length).toBe(2);

    // Verify unallocated endpoint returns remaining 1,000.00
    const unallocRes = await request(app)
      .get('/api/v1/payments/unallocated')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId);

    expect(unallocRes.status).toBe(200);
    const found = unallocRes.body.data.find((p) => p.id === paymentId);
    expect(found).toBeDefined();
    expect(found.unallocated_amount).toBe('1000.00');
  });

  it('P5: rejects over-allocation exceeding remaining payment balance or invoice balance due', async () => {
    const invId = crypto.randomUUID();
    upstreamClientService.setMockInvoice(invId, {
      id: invId,
      organization_id: orgId,
      invoice_number: 'INV-000012',
      grand_total: '5000.00',
      balance_due: '2000.00',
      currency: 'INR',
      status: 'partially_paid'
    });

    const payRes = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        customerId,
        amount: '5000.00',
        currency: 'INR',
        paymentMethod: 'cheque'
      });

    const paymentId = payRes.body.data.id;

    // Attempt to allocate 3000 to invoice that only has balance due 2000
    const overInvoiceRes = await request(app)
      .post(`/api/v1/payments/${paymentId}/allocations`)
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        allocations: [{ invoiceId: invId, amount: '3000.00' }]
      });

    expect(overInvoiceRes.status).toBe(400);
    expect(overInvoiceRes.body.error.message).toContain('exceeds invoice balance due');

    // Attempt to allocate 6000 from payment that only has 5000
    const overPaymentRes = await request(app)
      .post(`/api/v1/payments/${paymentId}/allocations`)
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        allocations: [{ invoiceId: invId, amount: '6000.00' }]
      });

    expect(overPaymentRes.status).toBe(400);
    expect(overPaymentRes.body.error.message).toContain('exceeds remaining unallocated payment balance');
  });

  it('P6: reverses allocation cleanly, restoring payment allocatable balance without deleting audit record', async () => {
    const invId = crypto.randomUUID();
    upstreamClientService.setMockInvoice(invId, {
      id: invId,
      organization_id: orgId,
      invoice_number: 'INV-000015',
      grand_total: '5000.00',
      balance_due: '5000.00',
      currency: 'INR',
      status: 'issued'
    });

    const payRes = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        customerId,
        amount: '5000.00',
        currency: 'INR',
        paymentMethod: 'upi',
        allocations: [{ invoiceId: invId, amount: '5000.00' }]
      });

    const payment = payRes.body.data;
    expect(payment.payment_status).toBe(PAYMENT_STATUSES.FULLY_ALLOCATED);
    const allocationId = payment.allocations[0].id;

    // Reverse allocation
    const revRes = await request(app)
      .post(`/api/v1/payments/allocations/${allocationId}/reverse`)
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        reason: 'Client requested reallocation to different project invoice'
      });

    expect(revRes.status).toBe(200);
    expect(revRes.body.success).toBe(true);
    expect(revRes.body.data.allocation.allocation_status).toBe(ALLOCATION_STATUSES.REVERSED);
    expect(revRes.body.data.allocation.reversal_reason).toContain('Client requested reallocation');
    expect(revRes.body.data.payment.allocated_amount).toBe('0.00');
    expect(revRes.body.data.payment.payment_status).toBe(PAYMENT_STATUSES.UNALLOCATED);
  });

  it('P7: performs controlled payment reversal, reversing allocations and locking payment', async () => {
    const invId = crypto.randomUUID();
    upstreamClientService.setMockInvoice(invId, {
      id: invId,
      organization_id: orgId,
      invoice_number: 'INV-000018',
      grand_total: '3000.00',
      balance_due: '3000.00',
      currency: 'INR',
      status: 'issued'
    });

    const payRes = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        customerId,
        amount: '3000.00',
        currency: 'INR',
        paymentMethod: 'cheque',
        allocations: [{ invoiceId: invId, amount: '3000.00' }]
      });

    const paymentId = payRes.body.data.id;

    // Reverse payment
    const revRes = await request(app)
      .post(`/api/v1/payments/${paymentId}/reverse`)
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        reason: 'Cheque bounced due to insufficient funds (Dishonored)',
        externalReference: 'BOUNCE-NOTICE-44'
      });

    expect(revRes.status).toBe(200);
    expect(revRes.body.data.payment_status).toBe(PAYMENT_STATUSES.REVERSED);
    expect(revRes.body.data.reversals.length).toBe(1);
    expect(revRes.body.data.reversals[0].reversal_reference).toContain('REV-');
    expect(revRes.body.data.reversals[0].reversal_reason).toContain('Cheque bounced');

    // Attempting to allocate reversed payment must be rejected with 400
    const reAllocRes = await request(app)
      .post(`/api/v1/payments/${paymentId}/allocations`)
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        allocations: [{ invoiceId: invId, amount: '1000.00' }]
      });

    expect(reAllocRes.status).toBe(400);
    expect(reAllocRes.body.error.message).toContain('Cannot allocate a reversed payment');
  });

  it('P8: records payment refund bounded by remaining unallocated balance', async () => {
    const payRes = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        customerId,
        amount: '4000.00',
        currency: 'INR',
        paymentMethod: 'bank_transfer'
      });

    const paymentId = payRes.body.data.id;

    // Refund 1,500
    const refundRes = await request(app)
      .post(`/api/v1/payments/${paymentId}/refund`)
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        amount: '1500.00',
        reason: 'Customer cancelled duplicate overpayment'
      });

    expect(refundRes.status).toBe(200);
    expect(refundRes.body.success).toBe(true);
    expect(refundRes.body.data.refund.refund_amount).toBe('1500.00');
    expect(refundRes.body.data.payment.allocated_amount).toBe('1500.00');

    // Exceeding remaining unallocated balance (2500) must be rejected
    const overRefundRes = await request(app)
      .post(`/api/v1/payments/${paymentId}/refund`)
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        amount: '3000.00',
        reason: 'Excess refund'
      });

    expect(overRefundRes.status).toBe(400);
    expect(overRefundRes.body.error.message).toContain('exceeds eligible unallocated balance');
  });

  it('P9: returns printable receipt representation and dashboard statistics', async () => {
    const payRes = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        customerId,
        amount: '12500.00',
        currency: 'INR',
        paymentMethod: 'bank_transfer',
        externalReference: 'UTR-771199',
        bankReference: 'SBI-REC-99'
      });

    const paymentId = payRes.body.data.id;

    // Receipt
    const receiptRes = await request(app)
      .get(`/api/v1/payments/${paymentId}/receipt`)
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId);

    expect(receiptRes.status).toBe(200);
    expect(receiptRes.body.success).toBe(true);
    expect(receiptRes.body.data.receiptNumber).toContain('REC-');
    expect(receiptRes.body.data.customer.name).toBe('Acme Global Logistics Pvt Ltd');
    expect(receiptRes.body.data.paymentDetails.amount).toBe('12500.00');

    // Dashboard stats
    const statsRes = await request(app)
      .get('/api/v1/payments/summary')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId);

    expect(statsRes.status).toBe(200);
    expect(statsRes.body.success).toBe(true);
    expect(Number(statsRes.body.data.totalRecordedAmount)).toBeGreaterThan(0);
    expect(statsRes.body.data.paymentCount).toBeGreaterThan(0);
  });
});
