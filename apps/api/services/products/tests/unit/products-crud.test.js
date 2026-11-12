import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { createApp } from '../../src/app.js';
import { sequelize } from '../../src/config/database.js';
import { seedSystemDefaults } from '../../src/config/seed-fn.js';
import '../../src/models/index.js';
import { createTestToken } from '../helpers/test-setup.js';

const app = createApp();

describe('Products Service - Unit & Catalog Workflow Tests', () => {
  const orgId = randomUUID();
  const userId = randomUUID();
  let token;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
    await seedSystemDefaults();
    token = createTestToken({ id: userId });
  });

  beforeEach(async () => {
    await sequelize.sync({ force: true });
    await seedSystemDefaults();
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it('U1: creates goods & services with explicit and auto-generated SKUs and records initial price history', async () => {
    // 1. Explicit SKU good
    const res1 = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        name: 'Enterprise Router X1',
        sku: 'rtr-x1',
        productType: 'good',
        hsnSacCode: '85176290',
        sellingPrice: 14999.5,
        purchaseCost: '9500.25',
        currency: 'INR',
        isTaxInclusive: false
      });

    expect(res1.status).toBe(201);
    expect(res1.body.success).toBe(true);
    expect(res1.body.data.sku).toBe('RTR-X1');
    expect(res1.body.data.selling_price).toBe('14999.50');
    expect(res1.body.data.purchase_cost).toBe('9500.25');

    // 2. Auto SKU service
    const res2 = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        name: 'Annual Network AMC',
        productType: 'service',
        hsnSacCode: '998313',
        sellingPrice: '25000.00'
      });

    expect(res2.status).toBe(201);
    expect(res2.body.data.sku).toBe('PRD-000001');
    expect(res2.body.data.product_type).toBe('service');

    // 3. Initial price history & activity recorded
    const phRes = await request(app)
      .get(`/api/v1/products/${res2.body.data.id}/price-history`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);

    expect(phRes.status).toBe(200);
    expect(phRes.body.data.length).toBe(1);
    expect(phRes.body.data[0].new_selling_price).toBe('25000.00');

    // 4. Reject negative price
    const negRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        name: 'Bad Price Item',
        sellingPrice: -10
      });

    expect(negRes.status).toBe(422);
  });

  it('U2: manages categories and subcategories, prevents cycles, and blocks unsafe deletion', async () => {
    const parentRes = await request(app)
      .post('/api/v1/products/categories')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({ name: 'Networking Hardware', description: 'Routers and switches' });

    expect(parentRes.status).toBe(201);
    const parentId = parentRes.body.data.id;

    const childRes = await request(app)
      .post('/api/v1/products/categories')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({ name: 'Edge Routers', parentId });

    expect(childRes.status).toBe(201);
    const childId = childRes.body.data.id;

    // Circular ancestry check (parent's parent cannot be child)
    const cycleRes = await request(app)
      .patch(`/api/v1/products/categories/${parentId}`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({ parentId: childId });

    expect(cycleRes.status).toBe(400);

    // Deleting parent with subcategory blocked
    const delParentRes = await request(app)
      .delete(`/api/v1/products/categories/${parentId}`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);

    expect(delParentRes.status).toBe(409);

    // Attach child to a product, then deleting child blocked
    await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        name: 'Switch Core S1',
        categoryId: parentId,
        subcategoryId: childId,
        sellingPrice: 8000
      });

    const delChildRes = await request(app)
      .delete(`/api/v1/products/categories/${childId}`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);

    expect(delChildRes.status).toBe(409);
  });

  it('U3: lists seeded system units and tax categories and creates custom org-scoped entries', async () => {
    const unitsRes = await request(app)
      .get('/api/v1/products/units')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);

    expect(unitsRes.status).toBe(200);
    expect(unitsRes.body.data.length).toBeGreaterThanOrEqual(13);

    const taxRes = await request(app)
      .get('/api/v1/products/tax-categories')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);

    expect(taxRes.status).toBe(200);
    expect(taxRes.body.data.length).toBeGreaterThanOrEqual(7);

    // Create custom unit & reject duplicate system code
    const dupUnitRes = await request(app)
      .post('/api/v1/products/units')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({ code: 'PCS', name: 'Duplicate Pieces' });
    expect(dupUnitRes.status).toBe(409);

    const customUnitRes = await request(app)
      .post('/api/v1/products/units')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({ code: 'BUNDLE', name: 'License Bundle' });
    expect(customUnitRes.status).toBe(201);

    const customTaxRes = await request(app)
      .post('/api/v1/products/tax-categories')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({ code: 'CESS_3', name: 'Special Cess 3%', taxRate: 3, taxType: 'custom' });
    expect(customTaxRes.status).toBe(201);
  });

  it('U4: tracks immutable price history and activity timeline on selling price and cost updates', async () => {
    const created = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        name: 'Cloud Backup Plan',
        productType: 'service',
        sellingPrice: 1000,
        purchaseCost: 400
      });

    const id = created.body.data.id;

    const updated = await request(app)
      .patch(`/api/v1/products/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        sellingPrice: 1250.75,
        purchaseCost: 450.25,
        priceChangeReason: 'Annual Q4 revision'
      });

    expect(updated.status).toBe(200);
    expect(updated.body.data.selling_price).toBe('1250.75');

    const historyRes = await request(app)
      .get(`/api/v1/products/${id}/price-history`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);

    expect(historyRes.status).toBe(200);
    expect(historyRes.body.data.length).toBe(2);
    expect(historyRes.body.data[0].previous_selling_price).toBe('1000.00');
    expect(historyRes.body.data[0].new_selling_price).toBe('1250.75');
    expect(historyRes.body.data[0].change_reason).toBe('Annual Q4 revision');

    const actRes = await request(app)
      .get(`/api/v1/products/${id}/activity`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);

    expect(actRes.status).toBe(200);
    expect(actRes.body.data.length).toBe(2);
  });

  it('U5: archives and restores products cleanly without deleting records', async () => {
    const created = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({ name: 'Legacy Modem', sellingPrice: 500 });
    const id = created.body.data.id;

    const archRes = await request(app)
      .post(`/api/v1/products/${id}/archive`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(archRes.status).toBe(200);
    expect(archRes.body.data.status).toBe('archived');

    // Excluded from default active list
    const listDefault = await request(app)
      .get('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(listDefault.body.data.length).toBe(0);

    // Visible with includeArchived=true
    const listArchived = await request(app)
      .get('/api/v1/products?includeArchived=true')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(listArchived.body.data.length).toBe(1);

    // Restore
    const restoreRes = await request(app)
      .post(`/api/v1/products/${id}/restore`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(restoreRes.status).toBe(200);
    expect(restoreRes.body.data.status).toBe('active');
  });

  it('U6: checks duplicates, filters catalog, and returns accurate non-fabricated stats', async () => {
    await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        name: 'GST Accounting Retainer',
        sku: 'ACC-RET-01',
        productType: 'service',
        hsnSacCode: '998221',
        sellingPrice: 5000
      });

    await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        name: 'Thermal Printer',
        sku: 'PRT-01',
        productType: 'good',
        sellingPrice: 3200
      });

    const dupRes = await request(app)
      .get('/api/v1/products/duplicates?name=gst+accounting')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(dupRes.status).toBe(200);
    expect(dupRes.body.data.hasDuplicates).toBe(true);
    expect(dupRes.body.data.matches[0].sku).toBe('ACC-RET-01');

    const statsRes = await request(app)
      .get('/api/v1/products/stats')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.totalProducts).toBe(2);
    expect(statsRes.body.data.goodsCount).toBe(1);
    expect(statsRes.body.data.servicesCount).toBe(1);
  });
});
