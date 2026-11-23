import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import { createApp } from '../../src/app.js';
import { runMigrations } from '../../src/config/migrate.js';
import { handleInboundEvent } from '../../src/consumers/notifications.consumer.js';
import { NotificationsService } from '../../src/services/notifications.service.js';
import { RecipientResolverService } from '../../src/services/recipient-resolver.service.js';
import { OutboxEvent } from '../../src/models/index.js';

describe('Notifications Microservice — Integration & AMQP Consumer Tests', () => {
  let app;

  beforeAll(async () => {
    await runMigrations();
    app = createApp();
  });

  it('GET /health returns 200 with service status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('notification-service');
  });

  it('GET /ready returns 200 when database is operational', async () => {
    const res = await request(app).get('/ready');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ready');
  });

  it('GET /api/v1/notifications/docs/openapi.json returns valid OpenAPI 3.0 specification', async () => {
    const res = await request(app).get('/api/v1/notifications/docs/openapi.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.info.title).toContain('Notifications Microservice');
  });

  it('Inbound domain event consumer creates in-app notification and outbox record', async () => {
    const orgId = crypto.randomUUID();
    const eventId = crypto.randomUUID();
    const recipientUser = 'usr-kavya-101'; // Kavya Hegde

    RecipientResolverService.registerTenantUser(orgId, {
      id: recipientUser,
      name: 'Kavya Hegde',
      role: 'accountant'
    });

    const domainEvent = {
      id: eventId,
      source: 'invoices-service',
      time: new Date().toISOString(),
      data: {
        organizationId: orgId,
        invoiceNumber: 'INV-2026-0042',
        invoiceId: 'inv-42',
        amount: 85000,
        customerName: 'Demo Cauvery Components'
      }
    };

    const processed = await handleInboundEvent(domainEvent, 'invoice.issued.v1');
    expect(processed).toBe(true);

    // Verify notification was created for recipient
    const query = await NotificationsService.queryNotifications(orgId, recipientUser);
    expect(query.notifications.length).toBeGreaterThanOrEqual(1);
    const createdNotif = query.notifications[0];
    expect(createdNotif.category).toBe('billing');
    expect(createdNotif.title).toContain('Invoice Issued');
    expect(createdNotif.body).toContain('Demo Cauvery Components');

    // Idempotency: re-handling with same event ID does not duplicate
    const secondTry = await handleInboundEvent(domainEvent, 'invoice.issued.v1');
    expect(secondTry).toBe(false);

    // Verify OutboxEvent created
    const outbox = await OutboxEvent.findOne({
      where: { aggregate_id: createdNotif.id }
    });
    expect(outbox).not.toBeNull();
    expect(outbox.status).toBe('PENDING');
  });
});
