import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { createApp } from '../../src/app.js';
import { sequelize } from '../../src/config/database.js';
import { seedSystemDefaults } from '../../src/config/seed-fn.js';
import { handleOrganizationEvent } from '../../src/consumers/organization.consumer.js';
import { tenantStatusService } from '../../src/services/tenant-status.service.js';
import '../../src/models/index.js';
import {
  ALL_PRODUCT_PERMISSIONS,
  VIEWER_PRODUCT_PERMISSIONS,
  createTestToken
} from '../helpers/test-setup.js';

const app = createApp();

describe('Products Service - Multi-Tenant Isolation & RBAC Security Tests', () => {
  const orgA = randomUUID();
  const orgB = randomUUID();
  const userA = randomUUID();
  const userB = randomUUID();

  let tokenA;
  let tokenB;
  let viewerTokenA;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
    await seedSystemDefaults();
    tokenA = createTestToken({ id: userA }, ALL_PRODUCT_PERMISSIONS);
    tokenB = createTestToken({ id: userB }, ALL_PRODUCT_PERMISSIONS);
    viewerTokenA = createTestToken({ id: userA }, VIEWER_PRODUCT_PERMISSIONS);
  });

  beforeEach(async () => {
    tenantStatusService.clear();
    await sequelize.sync({ force: true });
    await seedSystemDefaults();
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it('U7.1: enforces strict tenant isolation across Org A and Org B', async () => {
    const catA = await request(app)
      .post('/api/v1/products/categories')
      .set('Authorization', `Bearer ${tokenA}`)
      .set('x-organization-id', orgA)
      .send({ name: 'Org A Hardware' });
    expect(catA.status).toBe(201);

    const prodA = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${tokenA}`)
      .set('x-organization-id', orgA)
      .send({
        name: 'Confidential Org A SKU',
        sku: 'SEC-001',
        categoryId: catA.body.data.id,
        sellingPrice: 999.0,
        purchaseCost: 450.0
      });
    expect(prodA.status).toBe(201);
    const prodAId = prodA.body.data.id;

    // Org B cannot read, update, archive, restore, or inspect Org A's product
    const readB = await request(app)
      .get(`/api/v1/products/${prodAId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .set('x-organization-id', orgB);
    expect(readB.status).toBe(404);

    const patchB = await request(app)
      .patch(`/api/v1/products/${prodAId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .set('x-organization-id', orgB)
      .send({ name: 'Hijacked Name' });
    expect(patchB.status).toBe(404);

    const archiveB = await request(app)
      .post(`/api/v1/products/${prodAId}/archive`)
      .set('Authorization', `Bearer ${tokenB}`)
      .set('x-organization-id', orgB);
    expect(archiveB.status).toBe(404);

    // Org B cannot attach Org A's category to an Org B product
    const crossRef = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${tokenB}`)
      .set('x-organization-id', orgB)
      .send({
        name: 'Org B Product',
        categoryId: catA.body.data.id,
        sellingPrice: 100
      });
    expect(crossRef.status).toBe(400);

    // Spoofed organization_id in body never leaks or overrides context
    const spoofBody = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${tokenB}`)
      .set('x-organization-id', orgB)
      .send({
        name: 'Org B Real Product',
        organizationId: orgA,
        organization_id: orgA,
        sellingPrice: 100
      });
    expect(spoofBody.status).toBe(201);
    expect(spoofBody.body.data.organization_id).toBe(orgB);
  });

  it('U7.2: redacts purchase_cost from users without products.cost.read and blocks unauthorized price updates', async () => {
    const prod = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${tokenA}`)
      .set('x-organization-id', orgA)
      .send({
        name: 'High Margin License',
        sellingPrice: 10000,
        purchaseCost: 2200
      });
    expect(prod.status).toBe(201);
    const id = prod.body.data.id;

    // Viewer can read product and selling price, but purchase_cost MUST be redacted
    const viewerList = await request(app)
      .get('/api/v1/products')
      .set('Authorization', `Bearer ${viewerTokenA}`)
      .set('x-organization-id', orgA);
    expect(viewerList.status).toBe(200);
    expect(viewerList.body.data[0].selling_price).toBe('10000.00');
    expect(viewerList.body.data[0].purchase_cost).toBeUndefined();

    const viewerDetail = await request(app)
      .get(`/api/v1/products/${id}`)
      .set('Authorization', `Bearer ${viewerTokenA}`)
      .set('x-organization-id', orgA);
    expect(viewerDetail.status).toBe(200);
    expect(viewerDetail.body.data.purchase_cost).toBeUndefined();

    const viewerPH = await request(app)
      .get(`/api/v1/products/${id}/price-history`)
      .set('Authorization', `Bearer ${viewerTokenA}`)
      .set('x-organization-id', orgA);
    expect(viewerPH.status).toBe(200);
    expect(viewerPH.body.data[0].new_selling_price).toBe('10000.00');
    expect(viewerPH.body.data[0].new_purchase_cost).toBeUndefined();

    // User with products.update WITHOUT products.price.update cannot change sellingPrice
    const editorOnlyToken = createTestToken({ id: userA }, [
      'products.read',
      'products.update'
    ]);
    const blockedPriceUpdate = await request(app)
      .patch(`/api/v1/products/${id}`)
      .set('Authorization', `Bearer ${editorOnlyToken}`)
      .set('x-organization-id', orgA)
      .send({ sellingPrice: 1 });
    expect(blockedPriceUpdate.status).toBe(403);
  });

  it('U7.3: enforces deny-by-default authentication, JWT org spoofing rejection, and tenant suspension', async () => {
    // Missing auth
    const noAuth = await request(app)
      .get('/api/v1/products')
      .set('x-organization-id', orgA);
    expect(noAuth.status).toBe(401);

    // Mismatched JWT org claim vs header
    const pinnedToken = createTestToken({ id: userA, organizationId: orgA }, ALL_PRODUCT_PERMISSIONS);
    const mismatchRes = await request(app)
      .get('/api/v1/products')
      .set('Authorization', `Bearer ${pinnedToken}`)
      .set('x-organization-id', orgB);
    expect(mismatchRes.status).toBe(403);

    // Organization suspension via RabbitMQ event consumer immediately blocks API access
    await handleOrganizationEvent({
      type: 'organization.suspended.v1',
      data: { organizationId: orgA }
    });

    const suspendedRes = await request(app)
      .get('/api/v1/products')
      .set('Authorization', `Bearer ${tokenA}`)
      .set('x-organization-id', orgA);
    expect(suspendedRes.status).toBe(403);
  });
});
