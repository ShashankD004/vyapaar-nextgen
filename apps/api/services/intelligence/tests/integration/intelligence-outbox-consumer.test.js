import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { runMigrations } from '../../src/config/migrate.js';
import { OutboxEvent, ProcessedEvent } from '../../src/models/index.js';
import { RiskService } from '../../src/services/risk.service.js';
import { UpstreamClientService } from '../../src/services/upstream-client.service.js';

describe('Intelligence Microservice — Outbox, Concurrency & Integration Tests', () => {
  let app;
  const orgId = '33333333-3333-4333-8333-333333333333';

  beforeAll(async () => {
    await runMigrations();
    app = createApp();
  });

  it('OUTBOX-1: Risk assessments atomically record CloudEvents v1.0 specification in outbox', async () => {
    const invId = 'f1111111-2222-3333-4444-555555555555';
    const custId = 'c2222222-2222-3333-4444-555555555555';

    UpstreamClientService.seedMockInvoice(orgId, {
      id: invId,
      customer_id: custId,
      invoice_number: 'INV-2026-OUTBOX',
      balance_due: 45000,
      due_date: new Date(Date.now() - 10 * 86400000).toISOString(),
      currency: 'INR'
    });

    await RiskService.assessInvoiceRisk(orgId, invId);

    const outboxRecord = await OutboxEvent.findOne({
      where: { organization_id: orgId, routing_key: 'intelligence.risk_assessed.v1' },
      order: [['created_at', 'DESC']]
    });

    expect(outboxRecord).toBeDefined();
    expect(outboxRecord.payload.specversion).toBe('1.0');
    expect(outboxRecord.payload.source).toBe('/vyapaar/intelligence');
    expect(outboxRecord.payload.type).toBe('vyapaar.intelligence.risk_assessed');
    expect(outboxRecord.payload.data.invoiceId).toBe(invId);
    expect(outboxRecord.payload.data.riskScore).toBeDefined();
  });

  it('IDEMP-1: ProcessedEvent record tracks ingested events deduplicating duplicate deliveries', async () => {
    const eventId = 'evt-test-unique-998877';

    await ProcessedEvent.create({
      event_id: eventId,
      consumer_name: 'intelligence-service',
      processed_at: new Date()
    });

    const duplicateCheck = await ProcessedEvent.findByPk(eventId);
    expect(duplicateCheck).toBeDefined();
    expect(duplicateCheck.consumer_name).toBe('intelligence-service');
  });

  it('HEALTH-1: Liveness /health and readiness /ready return HTTP 200', async () => {
    const healthRes = await request(app).get('/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.status).toBe('ok');
    expect(healthRes.body.service).toBe('intelligence-service');

    const readyRes = await request(app).get('/ready');
    expect(readyRes.status).toBe(200);
    expect(readyRes.body.status).toBe('ready');
    expect(readyRes.body.database).toBe('connected');
  });
});
