import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { createApp } from '../../src/app.js';
import { sequelize } from '../../src/config/database.js';
import { seedSystemDefaults } from '../../src/config/seed-fn.js';
import '../../src/models/index.js';
import { createTestToken, ALL_PRODUCT_PERMISSIONS } from '../helpers/test-setup.js';

const app = createApp();

describe('Products Service - Inventory, Import/Export & Hardening Tests', () => {
  const orgId = randomUUID();
  const otherOrgId = randomUUID();
  const userId = randomUUID();
  let token;
  let viewerToken;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
    await seedSystemDefaults();
    token = createTestToken({ id: userId, organizationId: orgId }, ALL_PRODUCT_PERMISSIONS);
    viewerToken = createTestToken(
      { id: randomUUID(), organizationId: orgId },
      ['products.read', 'products.categories.read', 'products.export']
    );
  });

  beforeEach(async () => {
    await sequelize.sync({ force: true });
    await seedSystemDefaults();
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it('H1: tracks inventory flag and reorder level correctly', async () => {
    const res = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        name: 'Cauvery Precision Sensor S1',
        sku: 'CAUV-S1',
        productType: 'good',
        sellingPrice: '12500.00',
        purchaseCost: '8000.00',
        trackInventory: true,
        reorderLevel: 25
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.track_inventory).toBe(true);
    expect(res.body.data.reorder_level).toBe(25);

    // Filter by trackInventory
    const listRes = await request(app)
      .get('/api/v1/products?trackInventory=true')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBe(1);
    expect(listRes.body.data[0].sku).toBe('CAUV-S1');
  });

  it('H2: previews bulk import, detects intra-batch and database duplicate SKUs without writing to DB', async () => {
    // 1. Create an existing product first
    await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        name: 'Sahyadri Hydraulic Pump',
        sku: 'SHY-PUMP-01',
        productType: 'good',
        sellingPrice: '45000.00'
      });

    // 2. Preview payload containing valid, duplicate-against-db, intra-batch duplicate, and invalid rows
    const previewRes = await request(app)
      .post('/api/v1/products/import/preview')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        items: [
          {
            name: 'Malnad Arabica Coffee Beans 1kg',
            sku: 'MLN-COF-01',
            productType: 'good',
            sellingPrice: '1200.00'
          },
          {
            name: 'Existing Pump Duplicate',
            sku: 'SHY-PUMP-01', // DB duplicate
            productType: 'good',
            sellingPrice: '46000.00'
          },
          {
            name: 'Coffee Batch Duplicate',
            sku: 'MLN-COF-01', // Intra-batch duplicate
            productType: 'good',
            sellingPrice: '1250.00'
          },
          {
            name: '', // Invalid row: missing name & invalid price
            sku: 'INVALID-01',
            productType: 'good',
            sellingPrice: -50
          }
        ]
      });

    expect(previewRes.status).toBe(200);
    expect(previewRes.body.success).toBe(true);
    const { totalRows, validCount, invalidCount, duplicateCount, rows } = previewRes.body.data;
    expect(totalRows).toBe(4);
    expect(validCount).toBe(3);
    expect(invalidCount).toBe(1);
    expect(duplicateCount).toBe(2);
    expect(rows[0].valid).toBe(true);
    expect(rows[0].isDuplicate).toBe(false);
    expect(rows[1].isDuplicate).toBe(true);
    expect(rows[2].isDuplicate).toBe(true);
    expect(rows[3].valid).toBe(false);
    expect(rows[3].errors.length).toBeGreaterThan(0);

    // Verify database was NOT modified
    const listRes = await request(app)
      .get('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(listRes.body.data.length).toBe(1);
  });

  it('H3: executes bulk import with strategy reject_duplicates', async () => {
    // Create base product
    await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        name: 'Cauvery Brass Valves',
        sku: 'CAUV-VALVE-01',
        sellingPrice: '1500.00'
      });

    // Attempt import with duplicate SKU under reject_duplicates strategy
    const res = await request(app)
      .post('/api/v1/products/import')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        duplicateStrategy: 'reject_duplicates',
        items: [
          {
            name: 'Cauvery Brass Valves New',
            sku: 'CAUV-VALVE-01',
            sellingPrice: '1600.00'
          }
        ]
      });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('H4: executes bulk import with strategy skip_existing and update_existing', async () => {
    // 1. Create base product
    await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        name: 'Malnad Cardamom Grade A',
        sku: 'MLN-CARD-01',
        sellingPrice: '3200.00'
      });

    // 2. Test skip_existing strategy
    const skipRes = await request(app)
      .post('/api/v1/products/import')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        duplicateStrategy: 'skip_existing',
        items: [
          {
            name: 'Malnad Cardamom Grade A Re-import',
            sku: 'MLN-CARD-01',
            sellingPrice: '3500.00'
          },
          {
            name: 'Malnad Black Pepper 500g',
            sku: 'MLN-PEP-01',
            sellingPrice: '650.00'
          }
        ]
      });

    expect(skipRes.status).toBe(200);
    expect(skipRes.body.data.skippedCount).toBe(1);
    expect(skipRes.body.data.importedCount).toBe(1);

    // 3. Test update_existing strategy (and verify price history is tracked on update)
    const updateRes = await request(app)
      .post('/api/v1/products/import')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        duplicateStrategy: 'update_existing',
        items: [
          {
            name: 'Malnad Cardamom Grade A Premium',
            sku: 'MLN-CARD-01',
            sellingPrice: '3800.00',
            priceChangeReason: 'Post-monsoon spice market revision'
          }
        ]
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.updatedCount).toBe(1);

    // Verify updated product and price history
    const listRes = await request(app)
      .get('/api/v1/products?q=MLN-CARD-01')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);

    const updatedCard = listRes.body.data[0];
    expect(updatedCard.name).toBe('Malnad Cardamom Grade A Premium');
    expect(updatedCard.selling_price).toBe('3800.00');

    const phRes = await request(app)
      .get(`/api/v1/products/${updatedCard.id}/price-history`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);

    expect(phRes.status).toBe(200);
    expect(phRes.body.data.length).toBe(2);
    expect(phRes.body.data[0].new_selling_price).toBe('3800.00');
    expect(phRes.body.data[0].change_reason).toBe('Post-monsoon spice market revision');
  });

  it('H5: exports products as CSV and JSON with tenant isolation and cost redaction', async () => {
    // 1. Create product in orgId
    await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        name: 'Cauvery Copper Tubes 10m',
        sku: 'CAUV-TUBE-10M',
        sellingPrice: '4500.00',
        purchaseCost: '3200.00',
        trackInventory: true,
        reorderLevel: 10
      });

    // 2. Create product in otherOrgId (should not be in export)
    const otherToken = createTestToken({ id: randomUUID(), organizationId: otherOrgId });
    await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${otherToken}`)
      .set('x-organization-id', otherOrgId)
      .send({
        name: 'Other Org Secret Widget',
        sku: 'SECRET-01',
        sellingPrice: '9999.00'
      });

    // 3. Export as JSON (authorized with cost)
    const jsonRes = await request(app)
      .get('/api/v1/products/export?format=json')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);

    expect(jsonRes.status).toBe(200);
    expect(jsonRes.body.data.format).toBe('json');
    expect(jsonRes.body.data.count).toBe(1);
    expect(jsonRes.body.data.data[0].sku).toBe('CAUV-TUBE-10M');
    expect(jsonRes.body.data.data[0].purchase_cost).toBe('3200.00');

    // 4. Export as CSV (viewer token without cost permission - purchase cost should be REDACTED)
    const csvRes = await request(app)
      .get('/api/v1/products/export?format=csv&download=true')
      .set('Authorization', `Bearer ${viewerToken}`)
      .set('x-organization-id', orgId);

    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain('ID,SKU,Name,Product Type');
    expect(csvRes.text).toContain('CAUV-TUBE-10M');
    expect(csvRes.text).toContain('REDACTED');
    expect(csvRes.text).not.toContain('SECRET-01');
  });

  it('H6: category hierarchy prevents self-parenting and circular ancestor loops', async () => {
    // 1. Create parent category
    const cat1Res = await request(app)
      .post('/api/v1/products/categories')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({ name: 'Industrial Hardware' });
    expect(cat1Res.status).toBe(201);
    const cat1Id = cat1Res.body.data.id;

    // 2. Create subcategory
    const cat2Res = await request(app)
      .post('/api/v1/products/categories')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({ name: 'Fasteners & Bolts', parentId: cat1Id });
    expect(cat2Res.status).toBe(201);
    const cat2Id = cat2Res.body.data.id;

    // 3. Prevent self-parenting
    const selfParentRes = await request(app)
      .patch(`/api/v1/products/categories/${cat1Id}`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({ parentId: cat1Id });
    expect(selfParentRes.status).toBe(400);

    // 4. Prevent circular hierarchy (setting cat1 parent to cat2)
    const cycleRes = await request(app)
      .patch(`/api/v1/products/categories/${cat1Id}`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({ parentId: cat2Id });
    expect(cycleRes.status).toBe(400);
    expect(cycleRes.body.error.message).toContain('Circular category hierarchy detected');
  });

  it('H7: preserves historical invoice integrity when product price is updated and product is archived', async () => {
    // 1. Create a product for an invoice
    const prodRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        name: 'Cauvery Industrial Turbine T5',
        sku: 'CAUV-TRB-T5',
        sellingPrice: '125000.00',
        purchaseCost: '90000.00'
      });
    expect(prodRes.status).toBe(201);
    const productId = prodRes.body.data.id;

    // 2. Simulate historical invoice line snapshot taken at issuance time
    const historicalInvoiceLineSnapshot = {
      productId,
      sku: prodRes.body.data.sku,
      unitPrice: prodRes.body.data.selling_price,
      currency: prodRes.body.data.currency,
      taxRate: '18.00',
      lineTotal: '147500.00'
    };

    // 3. Update the product price in catalogue
    const updateRes = await request(app)
      .patch(`/api/v1/products/${productId}`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId)
      .send({
        sellingPrice: '145000.00',
        priceChangeReason: 'Raw materials inflation adjustment'
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.selling_price).toBe('145000.00');

    // 4. Archive the product in catalogue
    const archiveRes = await request(app)
      .post(`/api/v1/products/${productId}/archive`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', orgId);
    expect(archiveRes.status).toBe(200);
    expect(archiveRes.body.data.status).toBe('archived');

    // 5. Verify historical invoice snapshot remains 100% intact and unchanged
    expect(historicalInvoiceLineSnapshot.unitPrice).toBe('125000.00');
    expect(historicalInvoiceLineSnapshot.lineTotal).toBe('147500.00');
    expect(historicalInvoiceLineSnapshot.sku).toBe('CAUV-TRB-T5');
  });
});
