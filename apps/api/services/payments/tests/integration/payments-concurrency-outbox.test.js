import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { sequelize } from '../../src/config/database.js';
import { config } from '../../src/config/env.js';
import { upstreamClientService } from '../../src/services/upstream-client.service.js';
import { OutboxEvent } from '../../src/models/OutboxEvent.js';
import { paymentEventPublisher } from '../../src/events/payment.publisher.js';
import { handleInboundEvent as handleInboundInvoiceEvent } from '../../../invoices/src/consumers/invoice.consumer.js';
import { Invoice } from '../../../invoices/src/models/Invoice.js';
import { sequelize as invoiceDb } from '../../../invoices/src/config/database.js';

describe('Payments Microservice — Concurrency, Outbox CloudEvents & Invoice State Sync', () => {
  let app;
  const orgId = crypto.randomUUID();
  const userId = crypto.randomUUID();
  const customerId = crypto.randomUUID();
  let authToken;

  beforeAll(async () => {
    app = createApp();
    await sequelize.sync({ force: true });
    await invoiceDb.sync();

    authToken = jwt.sign(
      {
        sub: userId,
        email: 'concurrency@vyapaar.test',
        role: 'business_owner',
        organizationId: orgId,
        permissions: [
          'payments.read',
          'payments.create',
          'payments.record',
          'payments.allocate',
          'payments.reverse'
        ]
      },
      config.jwt.secret,
      { algorithm: 'HS256', issuer: config.jwt.issuer, audience: config.jwt.audience }
    );

    upstreamClientService.setMockCustomer(customerId, {
      id: customerId,
      organization_id: orgId,
      name: 'Enterprise Client Ltd'
    });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it('CONC-1: prevents over-allocation under concurrent parallel allocation requests', async () => {
    // Record payment of 10,000 INR
    const payRes = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        customerId,
        amount: '10000.00',
        paymentMethod: 'bank_transfer'
      });

    const paymentId = payRes.body.data.id;

    // Create 3 separate mock invoices of 6,000 INR each
    const inv1 = crypto.randomUUID();
    const inv2 = crypto.randomUUID();
    const inv3 = crypto.randomUUID();

    upstreamClientService.setMockInvoice(inv1, {
      id: inv1,
      organization_id: orgId,
      invoice_number: 'INV-PAR-01',
      grand_total: '6000.00',
      balance_due: '6000.00',
      currency: 'INR',
      status: 'issued'
    });
    upstreamClientService.setMockInvoice(inv2, {
      id: inv2,
      organization_id: orgId,
      invoice_number: 'INV-PAR-02',
      grand_total: '6000.00',
      balance_due: '6000.00',
      currency: 'INR',
      status: 'issued'
    });
    upstreamClientService.setMockInvoice(inv3, {
      id: inv3,
      organization_id: orgId,
      invoice_number: 'INV-PAR-03',
      grand_total: '6000.00',
      balance_due: '6000.00',
      currency: 'INR',
      status: 'issued'
    });

    // Fire 3 simultaneous requests to allocate 6,000 each (Total requested: 18,000 > 10,000 available)
    const promises = [
      request(app)
        .post(`/api/v1/payments/${paymentId}/allocations`)
        .set('Authorization', `Bearer ${authToken}`)
        .set('X-Organization-Id', orgId)
        .send({ allocations: [{ invoiceId: inv1, amount: '6000.00' }] }),
      request(app)
        .post(`/api/v1/payments/${paymentId}/allocations`)
        .set('Authorization', `Bearer ${authToken}`)
        .set('X-Organization-Id', orgId)
        .send({ allocations: [{ invoiceId: inv2, amount: '6000.00' }] }),
      request(app)
        .post(`/api/v1/payments/${paymentId}/allocations`)
        .set('Authorization', `Bearer ${authToken}`)
        .set('X-Organization-Id', orgId)
        .send({ allocations: [{ invoiceId: inv3, amount: '6000.00' }] })
    ];

    const results = await Promise.all(promises);
    const successful = results.filter((r) => r.status === 200);
    const rejected = results.filter((r) => r.status === 400);

    // Exactly one could succeed (6000 allocated, 4000 left), while others asking for 6000 must fail!
    expect(successful.length).toBe(1);
    expect(rejected.length).toBe(2);

    // Verify final payment allocated amount is exactly 6,000.00, not 18,000.00
    const finalPayment = await request(app)
      .get(`/api/v1/payments/${paymentId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId);

    expect(finalPayment.body.data.allocated_amount).toBe('6000.00');
  });

  it('OUTBOX-1: records CloudEvents v1.0 standard payloads in outbox_events', async () => {
    const payRes = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        customerId,
        amount: '7500.00',
        paymentMethod: 'upi',
        externalReference: 'UPI-OB-999'
      });

    const paymentId = payRes.body.data.id;

    const outboxRecord = await OutboxEvent.findOne({
      where: {
        organization_id: orgId,
        aggregate_id: paymentId,
        event_type: 'payment.created.v1'
      }
    });

    expect(outboxRecord).toBeDefined();
    expect(outboxRecord.status).toBe('pending'); // Never falsely marked published without RabbitMQ
    expect(outboxRecord.published_at).toBeNull();
    expect(outboxRecord.payload.specversion).toBe('1.0');
    expect(outboxRecord.payload.type).toBe('payment.created.v1');
    expect(outboxRecord.payload.data.amount).toBe('7500.00');
  });

  it('OUTBOX-2: keeps events pending when RabbitMQ is down, retries on publish error, and publishes on recovery', async () => {
    const payRes = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        customerId,
        amount: '2500.00',
        paymentMethod: 'bank_transfer',
        externalReference: 'NEFT-RETRY-1'
      });

    expect(payRes.status).toBe(201);
    const paymentId = payRes.body.data.id;
    const record = await OutboxEvent.findOne({
      where: { organization_id: orgId, aggregate_id: paymentId, event_type: 'payment.created.v1' }
    });
    expect(record.status).toBe('pending');

    // 1. RabbitMQ unavailable -> 0 dispatched, remains pending
    const downCount = await paymentEventPublisher.dispatchPendingOutboxEvents({ getChannel: () => null });
    expect(downCount).toBe(0);
    await record.reload();
    expect(record.status).toBe('pending');

    // 2. RabbitMQ channel throws -> remains pending, retry_count increments, last_error recorded
    const failingChannel = {
      publish: () => {
        throw new Error('Channel closed');
      }
    };
    const failCount = await paymentEventPublisher.dispatchPendingOutboxEvents({ getChannel: () => failingChannel });
    expect(failCount).toBe(0);
    await record.reload();
    expect(record.status).toBe('pending');
    expect(record.retry_count).toBe(1);
    expect(record.last_error).toContain('Channel closed');

    // 3. RabbitMQ recovers -> published and published_at populated
    const publishedMessages = [];
    const healthyChannel = {
      publish: (exchange, routingKey, content, options) => {
        publishedMessages.push({ exchange, routingKey, options, body: JSON.parse(content.toString()) });
        return true;
      }
    };
    const recoveredCount = await paymentEventPublisher.dispatchPendingOutboxEvents({ getChannel: () => healthyChannel });
    expect(recoveredCount).toBeGreaterThanOrEqual(1);
    await record.reload();
    expect(record.status).toBe('published');
    expect(record.published_at).not.toBeNull();
    expect(record.last_error).toBeNull();
    expect(publishedMessages.some((m) => m.options?.messageId === record.event_id)).toBe(true);
  });

  it('SYNC-1: Invoices Service consumer successfully synchronizes state from payment.allocated.v1 and payment.allocation_reversed.v1', async () => {
    // Create actual Invoice record in Invoices DB
    const invoice = await Invoice.create({
      organization_id: orgId,
      customer_id: customerId,
      customer_name: 'Enterprise Client Ltd',
      customer_name_snapshot: 'Enterprise Client Ltd',
      customer_snapshot: { id: customerId, name: 'Enterprise Client Ltd' },
      draft_reference: 'DFT-000001',
      invoice_number: 'INV-SYNC-001',
      invoice_date: '2026-11-20',
      issue_date: '2026-11-20',
      due_date: '2026-12-20',
      subtotal: '10000.00',
      tax_total: '0.00',
      discount_total: '0.00',
      grand_total: '10000.00',
      paid_amount: '0.00',
      credited_amount: '0.00',
      balance_due: '10000.00',
      currency: 'INR',
      status: 'issued',
      created_by: userId
    });

    // 1. Send payment.allocated.v1 event with 6,000 INR
    await handleInboundInvoiceEvent({
      id: crypto.randomUUID(),
      type: 'payment.allocated.v1',
      data: {
        organization_id: orgId,
        invoice_id: invoice.id,
        allocated_amount: '6000.00'
      }
    });

    await invoice.reload();
    expect(Number(invoice.paid_amount)).toBe(6000);
    expect(Number(invoice.balance_due)).toBe(4000);
    expect(invoice.status).toBe('partially_paid');

    // 2. Send payment.allocated.v1 event with remaining 4,000 INR -> fully paid
    await handleInboundInvoiceEvent({
      id: crypto.randomUUID(),
      type: 'payment.allocated.v1',
      data: {
        organization_id: orgId,
        invoice_id: invoice.id,
        allocated_amount: '4000.00'
      }
    });

    await invoice.reload();
    expect(Number(invoice.paid_amount)).toBe(10000);
    expect(Number(invoice.balance_due)).toBe(0);
    expect(invoice.status).toBe('paid');

    // 3. Send payment.allocation_reversed.v1 event with 4,000 INR -> reverts to partially_paid
    await handleInboundInvoiceEvent({
      id: crypto.randomUUID(),
      type: 'payment.allocation_reversed.v1',
      data: {
        organization_id: orgId,
        invoice_id: invoice.id,
        allocated_amount: '4000.00'
      }
    });

    await invoice.reload();
    expect(Number(invoice.paid_amount)).toBe(6000);
    expect(Number(invoice.balance_due)).toBe(4000);
    expect(invoice.status).toBe('partially_paid');

    // 4. Duplicate delivery of the exact same event ID must be idempotent (no double credit)
    const duplicateEventId = crypto.randomUUID();
    const dupEvent = {
      id: duplicateEventId,
      type: 'payment.allocated.v1',
      data: {
        organization_id: orgId,
        invoice_id: invoice.id,
        allocated_amount: '1000.00'
      }
    };
    await handleInboundInvoiceEvent(dupEvent);
    await handleInboundInvoiceEvent(dupEvent);

    await invoice.reload();
    expect(Number(invoice.paid_amount)).toBe(7000);
    expect(Number(invoice.balance_due)).toBe(3000);
  });

  it('API-DOCS & HEALTH: exposes OpenAPI documentation, health and readiness endpoints', async () => {
    const healthRes = await request(app).get('/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.status).toBe('ok');
    expect(healthRes.body.service).toBe('payments-service');

    const readyRes = await request(app).get('/ready');
    expect(readyRes.status).toBe(200);
    expect(readyRes.body.ready).toBe(true);

    const docsRes = await request(app).get('/api/v1/payments/docs/openapi.json');
    expect(docsRes.status).toBe(200);
    expect(docsRes.body.openapi).toBe('3.0.3');
    expect(docsRes.body.info.title).toContain('Payments Microservice');
  });
});
