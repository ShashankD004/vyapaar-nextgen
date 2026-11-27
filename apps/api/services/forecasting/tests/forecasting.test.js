import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { createApp } from '../src/app.js';
import { sequelize } from '../src/models/index.js';

const app = createApp();
const ORG_1 = randomUUID();
const token = jwt.sign({ sub: randomUUID(), roles: ['business_owner'] }, 'your_jwt_secret_key_minimum_32_characters_here', { issuer: 'vyapaar.auth', audience: 'vyapaar.client' });

describe('Phase 26 — Forecasting Service Tests', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  it('computes base, conservative, and best-case scenarios in isolated simulation without treating promises as confirmed cash', async () => {
    const res = await request(app)
      .post('/api/v1/forecasting/simulate')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_1)
      .send({
        invoices: [{ currency: 'INR', outstandingAmount: '10000.00' }],
        promises: [{ currency: 'INR', amount: '5000.00' }]
      });
    expect(res.status).toBe(200);
    expect(res.body.data.isolatedSimulation).toBe(true);
    expect(res.body.data.scenarios.INR.baseCaseInflow).toBe('7500.00');
    expect(res.body.data.scenarios.INR.conservativeInflow).toBe('5000.00');
    expect(res.body.data.scenarios.INR.bestCaseInflow).toBe('9500.00');
    expect(res.body.data.scenarios.INR.promisedPaymentsUnconfirmed).toBe('5000.00');
  });
});
