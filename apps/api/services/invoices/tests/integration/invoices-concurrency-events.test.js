import http from 'node:http';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { createApp } from '../../src/app.js';
import { config } from '../../src/config/env.js';
import { sequelize } from '../../src/config/database.js';
import { handleInboundEvent } from '../../src/consumers/invoice.consumer.js';
import { Invoice, OutboxEvent } from '../../src/models/index.js';
import { createTestToken } from '../helpers/test-setup.js';

const app = createApp();

describe('Invoices Service - Concurrency, Outbox, Upstream Snapshots & Idempotent Sync Tests', () => {
  const orgId = randomUUID();
  const userId = randomUUID();
  const customerId = randomUUID();
  const productId = randomUUID();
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

  it('I5: assigns gap-free sequential INV-XXXXXX numbers under parallel issuance', async () => {
    const draftIds = [];
    for (let i = 0; i < 6; i += 1) {
      const res = await request(app)
        .post('/api/v1/invoices')
        .set('Authorization', `Bearer ${token}`)
        .set('x-organization-id', orgId)
        .send({
          customerId,
          customerSnapshot: { customer_name: `Concurrent Client ${i}` },
          lines: [{ name: 'SKU', quantity: 1, unitPrice: 100, taxRate: 0 }]
        });
      draftIds.push(res.body.data.id);
    }

    const issuedResponses = await Promise.all(
      draftIds.map((id) =>
        request(app)
          .post(`/api/v1/invoices/${id}/issue`)
          .set('Authorization', `Bearer ${token}`)
          .set('x-organization-id', orgId)
      )
    );

    issuedResponses.forEach((r) => expect(r.status).toBe(200));
    const numbers = issuedResponses.map((r) => r.body.data.invoice_number).sort();
    expect(numbers).toEqual([
      'INV-000001',
      'INV-000002',
      'INV-000003',
      'INV-000004',
      'INV-000005',
      'INV-000006'
    ]);

    // Verify transactional outbox recorded invoice.created and invoice.issued CloudEvents
    const outbox = await OutboxEvent.findAll({ where: { organization_id: orgId } });
    expect(outbox.length).toBe(12);
    expect(outbox.filter((e) => e.payload.eventType === 'invoice.issued.v1')).toHaveLength(6);
  });

  it('I6: resolves live upstream Customer/Product details on creation, stays immutable after upstream changes, and consumes payment.allocated.v1 idempotently', async () => {
    let customerNameLive = 'Original Zenith Corp';
    let productPriceLive = '2500.00';

    const mockServer = http.createServer((req, res) => {
      res.setHeader('Content-Type', 'application/json');
      if (req.url === `/api/v1/customers/${customerId}`) {
        res.end(
          JSON.stringify({
            success: true,
            data: {
              id: customerId,
              customer_code: 'CUS-000123',
              customer_name: customerNameLive,
              gstin: '27AAAAA0000A1Z5',
              payment_terms_days: 15,
              addresses: [{ address_type: 'billing', city: 'Mumbai', is_default: true }]
            }
          })
        );
        return;
      }
      if (req.url === `/api/v1/products/${productId}`) {
        res.end(
          JSON.stringify({
            success: true,
            data: {
              id: productId,
              sku: 'PRD-000777',
              name: 'Managed Firewall',
              hsn_sac_code: '8517',
              selling_price: productPriceLive,
              unit: { code: 'PCS' },
              taxCategory: { tax_rate: '18.00' }
            }
          })
        );
        return;
      }
      res.statusCode = 404;
      res.end(JSON.stringify({ success: false }));
    });

    await new Promise((resolve) => mockServer.listen(0, '127.0.0.1', resolve));
    const port = mockServer.address().port;
    const prevCustomersUrl = config.customers.url;
    const prevProductsUrl = config.products.url;
    config.customers.url = `http://127.0.0.1:${port}`;
    config.products.url = `http://127.0.0.1:${port}`;

    try {
      const createRes = await request(app)
        .post('/api/v1/invoices')
        .set('Authorization', `Bearer ${token}`)
        .set('x-organization-id', orgId)
        .send({
          customerId,
          lines: [{ productId, quantity: '2' }]
        });

      expect(createRes.status).toBe(201);
      const invId = createRes.body.data.id;
      expect(createRes.body.data.customer_name).toBe('Original Zenith Corp');
      expect(createRes.body.data.grand_total).toBe('5900.00'); // 2 * 2500 + 18% GST

      await request(app)
        .post(`/api/v1/invoices/${invId}/issue`)
        .set('Authorization', `Bearer ${token}`)
        .set('x-organization-id', orgId);

      // Mutate upstream customer & product AFTER issuance
      customerNameLive = 'Renamed Corp';
      productPriceLive = '9999.00';

      // Issued invoice MUST retain historical snapshot
      const readRes = await request(app)
        .get(`/api/v1/invoices/${invId}`)
        .set('Authorization', `Bearer ${token}`)
        .set('x-organization-id', orgId);
      expect(readRes.body.data.customer_name).toBe('Original Zenith Corp');
      expect(readRes.body.data.grand_total).toBe('5900.00');

      // Test idempotent payment.allocated.v1 consumption
      const evt1Id = randomUUID();
      await handleInboundEvent({
        id: evt1Id,
        type: 'payment.allocated.v1',
        data: { organization_id: orgId, invoice_id: invId, allocated_amount: '2000.00' }
      });
      // Re-deliver same event ID -> ignored idempotently!
      await handleInboundEvent({
        id: evt1Id,
        type: 'payment.allocated.v1',
        data: { organization_id: orgId, invoice_id: invId, allocated_amount: '2000.00' }
      });

      const afterPartial = await Invoice.findByPk(invId);
      expect(afterPartial.paid_amount == '2000.00' || Number(afterPartial.paid_amount) === 2000).toBe(true);
      expect(afterPartial.balance_due == '3900.00' || Number(afterPartial.balance_due) === 3900).toBe(true);
      expect(afterPartial.status).toBe('partially_paid');
    } finally {
      config.customers.url = prevCustomersUrl;
      config.products.url = prevProductsUrl;
      await new Promise((resolve) => mockServer.close(resolve));
    }

    // Health and OpenAPI
    const health = await request(app).get('/health');
    expect(health.status).toBe(200);
    expect(health.body.service).toBe('invoice-service');

    const docs = await request(app).get('/docs/openapi.json');
    expect(docs.status).toBe(200);
    expect(docs.body.openapi).toBe('3.0.3');
  });

  it('I7: rejects invalid/cross-tenant customer or archived product from upstream and returns 503 when upstream unavailable without snapshot', async () => {
    const http = await import('node:http');
    const prevCustomersUrl = config.customers.url;
    const prevProductsUrl = config.products.url;

    const mockServer = http.createServer((req, res) => {
      res.setHeader('Content-Type', 'application/json');
      if (req.url.includes('/customers/00000000-0000-4000-8000-000000000404')) {
        res.statusCode = 404;
        res.end(JSON.stringify({ success: false }));
        return;
      }
      if (req.url.includes('/customers/')) {
        res.end(
          JSON.stringify({
            success: true,
            data: { id: 'cust-ok', customer_name: 'Verified Upstream Co', status: 'active' }
          })
        );
        return;
      }
      if (req.url.includes('/products/')) {
        res.end(
          JSON.stringify({
            success: true,
            data: { id: 'prod-arch', name: 'Old Discontinued SKU', status: 'archived' }
          })
        );
        return;
      }
      res.statusCode = 404;
      res.end('{}');
    });

    await new Promise((resolve) => mockServer.listen(0, '127.0.0.1', resolve));
    const port = mockServer.address().port;

    try {
      config.customers.url = `http://127.0.0.1:${port}`;
      config.products.url = `http://127.0.0.1:${port}`;

      // Missing/cross-tenant customer -> 400
      const missingCust = await request(app)
        .post('/api/v1/invoices')
        .set('Authorization', `Bearer ${token}`)
        .set('x-organization-id', orgId)
        .send({
          customerId: '00000000-0000-4000-8000-000000000404',
          lines: [{ name: 'Item', quantity: 1, unitPrice: 100 }]
        });
      expect(missingCust.status).toBe(400);

      // Archived product -> 400
      const archProd = await request(app)
        .post('/api/v1/invoices')
        .set('Authorization', `Bearer ${token}`)
        .set('x-organization-id', orgId)
        .send({
          customerId: randomUUID(),
          lines: [{ productId: randomUUID(), quantity: 1 }]
        });
      expect(archProd.status).toBe(400);

      // Unreachable upstream customer service without fallbackSnapshot -> 503
      config.customers.url = 'http://127.0.0.1:1';
      const downCust = await request(app)
        .post('/api/v1/invoices')
        .set('Authorization', `Bearer ${token}`)
        .set('x-organization-id', orgId)
        .send({
          customerId: randomUUID(),
          lines: [{ name: 'Item', quantity: 1, unitPrice: 100 }]
        });
      expect(downCust.status).toBe(503);
    } finally {
      config.customers.url = prevCustomersUrl;
      config.products.url = prevProductsUrl;
      await new Promise((resolve) => mockServer.close(resolve));
    }
  });
});
