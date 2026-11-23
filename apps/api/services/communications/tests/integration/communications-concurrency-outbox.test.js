import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { runMigrations } from '../../src/config/migrate.js';
import { config } from '../../src/config/env.js';
import { OutboxEvent } from '../../src/models/OutboxEvent.js';
import { CommunicationsConsumer } from '../../src/consumers/communications.consumer.js';
import { RequestRepository } from '../../src/repositories/request.repository.js';
import { TemplateService } from '../../src/services/template.service.js';

describe('Communications Microservice — Concurrency, Outbox & Event Ingestion Tests', () => {
  let app;
  const orgId = '77777777-7777-4777-8777-777777777777';
  let token;

  beforeAll(async () => {
    await runMigrations();
    app = createApp();

    token = jwt.sign(
      {
        sub: '88888888-8888-4888-8888-888888888888',
        email: 'shreya.deshpande@karnataka-machinery.example.com',
        role: 'business_owner',
        organizationId: orgId,
        permissions: ['*']
      },
      config.jwt.accessSecret,
      { issuer: config.jwt.issuer, audience: config.jwt.audience }
    );

    await TemplateService.seedDefaultTemplates(orgId);
  });

  it('CONC-1: Concurrent message requests generate strictly unique COM-YYYYMM-XXXXX references', async () => {
    const recipients = [
      { name: 'Aarav Sharma', phone: '9845011111' },
      { name: 'Priya Nair', phone: '9845022222' },
      { name: 'Arjun Menon', phone: '9845033333' },
      { name: 'Ananya Desai', phone: '9845044444' }
    ];

    const responses = await Promise.all(
      recipients.map((r) =>
        request(app)
          .post('/api/v1/communications/messages')
          .set('Authorization', `Bearer ${token}`)
          .set('X-Organization-Id', orgId)
          .send({
            recipientName: r.name,
            recipientAddress: r.phone,
            channel: 'sms',
            communicationType: 'custom_message',
            body: `Hello ${r.name}, your account is updated.`
          })
      )
    );

    const references = responses.map((res) => {
      expect(res.status).toBe(201);
      return res.body.data.communication_reference;
    });

    // Check strict uniqueness
    const uniqueRefs = new Set(references);
    expect(uniqueRefs.size).toBe(recipients.length);
  });

  it('OUTBOX-1: Transactional outbox records CloudEvents v1.0 specifications', async () => {
    const res = await request(app)
      .post('/api/v1/communications/messages')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Organization-Id', orgId)
      .send({
        recipientName: 'Vikram Reddy',
        recipientAddress: 'vikram.reddy@mysuru-electrical.example.com',
        channel: 'email',
        communicationType: 'custom_message',
        subject: 'Audit Report',
        body: 'Hello Vikram Reddy, review complete.'
      });

    expect(res.status).toBe(201);
    const msgId = res.body.data.id;

    const outbox = await OutboxEvent.findOne({
      where: { aggregate_id: msgId }
    });

    expect(outbox).toBeDefined();
    expect(outbox.event_type).toBe('vyapaar.communication.submitted');
    expect(outbox.payload.id).toBe(msgId);
    expect(outbox.payload.recipient_name).toBe('Vikram Reddy');
  });

  it('IDEMP-1: Inbound consumer handles invoice.issued.v1 and creates notifications idempotently', async () => {
    const eventEnvelope = {
      id: 'event-uuid-inv-issued-001',
      type: 'vyapaar.invoice.issued',
      correlationId: 'corr-inv-001',
      data: {
        id: 'inv-uuid-001',
        organization_id: orgId,
        customer_id: 'cust-uuid-001',
        customer_name: 'Harish Gowda',
        customer_phone: '9845055667',
        organization_name: 'Demo Kaveri Packaging',
        invoice_number: 'INV-2026-901',
        currency: 'INR',
        grand_total: '64,000.00',
        due_date: '10/12/2026'
      }
    };

    // First consumption
    const firstPass = await CommunicationsConsumer.handleInboundEvent(eventEnvelope);
    expect(firstPass).toBe(true);

    // Second consumption (idempotency check)
    const secondPass = await CommunicationsConsumer.handleInboundEvent(eventEnvelope);
    expect(secondPass).toBe(true);

    // Verify request created
    const found = await RequestRepository.list(orgId, { customerId: 'cust-uuid-001' });
    expect(found.count).toBe(1);
    expect(found.rows[0].recipient_name).toBe('Harish Gowda');
    expect(found.rows[0].recipient_address).toBe('+919845055667');
  });

  it('HEALTH-1: Microservice probes and OpenAPI specifications are healthy', async () => {
    const health = await request(app).get('/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');

    const ready = await request(app).get('/ready');
    expect(ready.status).toBe(200);
    expect(ready.body.checks.database).toBe('ok');

    const openapi = await request(app).get('/api/v1/communications/docs/openapi.json');
    expect(openapi.status).toBe(200);
    expect(openapi.body.paths['/messages']).toBeDefined();
  });
});
