import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { createApp, setAnalyticsSourceFetcherForTest } from '../src/app.js';
import { sequelize } from '../src/models/index.js';

const app = createApp();
const ORG_1 = randomUUID();
const token = jwt.sign({ sub: randomUUID(), roles: ['business_owner'] }, 'your_jwt_secret_key_minimum_32_characters_here', { issuer: 'vyapaar.auth', audience: 'vyapaar.client' });

describe('Phase 26 — Analytics Service Tests', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });
    setAnalyticsSourceFetcherForTest(async () => ({
      invoices: [
        { currency: 'INR', totalAmount: '10000.00', outstandingAmount: '4000.00', status: 'partially_paid' },
        { currency: 'INR', totalAmount: '2500.00', outstandingAmount: '2500.00', status: 'draft' },
        { currency: 'INR', totalAmount: '1500.00', outstandingAmount: '0.00', status: 'voided' },
        { currency: 'USD', totalAmount: '500.00', outstandingAmount: '500.00', status: 'issued' }
      ],
      payments: [
        { currency: 'INR', amount: '6000.00', status: 'CONFIRMED' },
        { currency: 'INR', amount: '2000.00', status: 'PROMISED_UNCONFIRMED' }
      ]
    }));
  });

  it('computes currency-isolated BigInt KPIs and excludes draft, voided, and unconfirmed promises', async () => {
    const res = await request(app).get('/api/v1/analytics/kpis').set('Authorization', `Bearer ${token}`).set('x-organization-id', ORG_1);
    expect(res.status).toBe(200);
    expect(res.body.data.currencyKPIs.INR.billedAmount).toBe('10000.00');
    expect(res.body.data.currencyKPIs.INR.collectedAmount).toBe('6000.00');
    expect(res.body.data.currencyKPIs.INR.outstandingAmount).toBe('4000.00');
    expect(res.body.data.currencyKPIs.INR.invoiceCount).toBe(1);
    expect(res.body.data.currencyKPIs.USD.billedAmount).toBe('500.00');
  });
});
