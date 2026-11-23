import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import { createApp } from '../../src/app.js';
import { runMigrations } from '../../src/config/migrate.js';
import { handleDomainEvent } from '../../src/consumers/audit.consumer.js';
import { AuditService } from '../../src/services/audit.service.js';
import { OutboxEvent } from '../../src/models/index.js';

describe('Audit Microservice — Integration & Outbox Tests', () => {
  let app;

  beforeAll(async () => {
    await runMigrations();
    app = createApp();
  });

  it('GET /health returns 200 with service status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('audit-service');
  });

  it('GET /ready returns 200 when database is operational', async () => {
    const res = await request(app).get('/ready');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ready');
  });

  it('GET /api/v1/audit/docs/openapi.json returns valid OpenAPI 3.0 specification', async () => {
    const res = await request(app).get('/api/v1/audit/docs/openapi.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.info.title).toContain('Audit Microservice');
  });

  it('Inbound domain event consumer records audit event and creates outbox entry', async () => {
    const orgId = crypto.randomUUID();
    const eventId = crypto.randomUUID();

    const domainEvent = {
      id: eventId,
      source: 'invoices-service',
      time: new Date().toISOString(),
      correlationId: 'trace-kavya-audit-consumer-1',
      actorId: 'usr-kavya-101',
      actorName: 'Kavya Hegde',
      actorType: 'user',
      data: {
        organizationId: orgId,
        invoiceId: 'inv-cauvery-888',
        amount: 125000,
        customerName: 'Demo Cauvery Components'
      }
    };

    const processed = await handleDomainEvent(domainEvent, 'invoice.issued.v1');
    expect(processed).toBe(true);

    // Verify audit event persisted
    const query = await AuditService.queryEvents(orgId, { action: 'invoice.issued.v1' });
    expect(query.events.length).toBe(1);
    expect(query.events[0].category).toBe('billing');
    expect(query.events[0].resource_type).toBe('invoice');
    expect(query.events[0].actor_display_name).toBe('Kavya Hegde');

    // Deduplication check: re-running with same eventId returns false
    const secondTry = await handleDomainEvent(domainEvent, 'invoice.issued.v1');
    expect(secondTry).toBe(false);

    // Verify outbox entry created
    const outboxRecord = await OutboxEvent.findOne({
      where: { aggregate_id: query.events[0].id }
    });
    expect(outboxRecord).not.toBeNull();
    expect(outboxRecord.status).toBe('PENDING');
  });
});
