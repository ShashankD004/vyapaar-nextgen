import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { runMigrations } from '../../src/config/migrate.js';
import { config } from '../../src/config/env.js';
import { calculateCustomerBehaviour } from '../../src/engines/customer-behaviour.engine.js';
import { calculateInvoiceRisk } from '../../src/engines/invoice-risk.engine.js';
import { generateCashRecoveryForecast } from '../../src/engines/forecasting.engine.js';
import { simulateCashRecoveryScenario } from '../../src/engines/simulator.engine.js';
import { generateRecommendations } from '../../src/engines/recommendations.engine.js';
import { UpstreamClientService } from '../../src/services/upstream-client.service.js';

describe('Intelligence Microservice — Comprehensive Unit & Engine Tests (Module 12)', () => {
  let app;
  const orgId = '11111111-1111-4111-8111-111111111111';
  const userId = 'user-raghavendra-gowda';

  const validToken = jwt.sign(
    {
      userId,
      email: 'raghavendra.gowda@namma-industrial.example.com',
      role: 'admin',
      permissions: [
        'intelligence.read',
        'intelligence.copilot',
        'intelligence.recommendations.manage',
        'intelligence.forecasts.manage'
      ]
    },
    config.jwt.accessSecret,
    { expiresIn: '1h' }
  );

  beforeAll(async () => {
    await runMigrations();
    app = createApp();
  });

  beforeEach(() => {
    UpstreamClientService.clearMocks();
  });

  describe('1. Customer Behaviour Engine Unit Tests', () => {
    it('ENG-1: Computes average delay, on-time rate, and promise fulfillment for Karnataka debtor', () => {
      const invoices = [
        {
          id: 'inv-1',
          total_amount: 50000,
          status: 'paid',
          due_date: '2026-11-01T00:00:00Z',
          paid_at: '2026-11-05T00:00:00Z' // 4 days delay
        },
        {
          id: 'inv-2',
          total_amount: 30000,
          status: 'paid',
          due_date: '2026-11-10T00:00:00Z',
          paid_at: '2026-11-08T00:00:00Z' // On time (0 delay)
        }
      ];

      const promises = [
        { id: 'prom-1', status: 'fulfilled' },
        { id: 'prom-2', status: 'broken' }
      ];

      const result = calculateCustomerBehaviour({
        invoices,
        payments: [{ amount: 80000 }],
        promises,
        outstandingBalance: 20000,
        currency: 'INR'
      });

      expect(result.paymentDelayAvgDays).toBe(2.0); // (4 + 0) / 2
      expect(result.onTimePaymentRate).toBe(50.0);   // 1 of 2
      expect(result.promiseFulfillmentRate).toBe(50.0); // 1 of 2
      expect(result.totalInvoiced).toBe('80000.00');
      expect(result.currency).toBe('INR');
      expect(result.riskScore).toBeGreaterThan(0);
    });
  });

  describe('2. Invoice Risk Scoring Engine Unit Tests', () => {
    it('ENG-2: Evaluates 6-factor explainable risk scoring with transparent factor breakdown', () => {
      const invoice = {
        id: 'inv-test-42',
        invoice_number: 'INV-2026-0042',
        balance_due: 75000, // Exposure > 50,000 -> 10 pts
        due_date: new Date(Date.now() - 45 * 86400000).toISOString() // 45 days overdue -> 15 pts
      };

      const customerProfile = {
        on_time_payment_rate: 60.0 // 50-75% -> 10 pts
      };

      const result = calculateInvoiceRisk({
        invoice,
        customerProfile,
        brokenPromisesCount: 1, // 10 pts
        activeDisputesCount: 1, // 10 pts
        daysSinceLastActivity: 10 // 5 pts
      });

      // Total expected = 15 + 10 + 10 + 10 + 10 + 5 = 60 pts -> HIGH risk band
      expect(result.riskScore).toBe(60);
      expect(result.riskBand).toBe('high');
      expect(result.factorScores.days_overdue.score).toBe(15);
      expect(result.factorScores.broken_promises.score).toBe(10);
      expect(result.factorScores.active_disputes.score).toBe(10);
      expect(result.recommendationSummary).toContain('INV-2026-0042');
    });
  });

  describe('3. Cash Recovery Forecasting Engine Unit Tests', () => {
    it('ENG-3: Projects conservative, expected, and optimistic recoveries with strict currency isolation', () => {
      const invoices = [
        {
          id: 'inv-1',
          balance_due: 100000,
          due_date: new Date(Date.now() + 10 * 86400000).toISOString(), // Not due
          currency: 'INR'
        },
        {
          id: 'inv-2',
          balance_due: 50000,
          due_date: new Date(Date.now() - 15 * 86400000).toISOString(), // 1-30 days overdue
          currency: 'INR'
        },
        {
          id: 'inv-usd',
          balance_due: 5000,
          due_date: new Date(Date.now() + 5 * 86400000).toISOString(),
          currency: 'USD' // Must be isolated from INR
        }
      ];

      const promises = [
        { id: 'p1', amount: 25000, status: 'pending', currency: 'INR' }
      ];

      const forecast = generateCashRecoveryForecast({
        invoices,
        promises,
        period: 'weekly',
        currency: 'INR'
      });

      // Total INR outstanding: 150000.00
      expect(forecast.totalOutstanding).toBe('150000.00');
      expect(forecast.currency).toBe('INR');
      // Conservative: 100000 * 0.8 + 50000 * 0.6 = 110000.00
      expect(forecast.conservativeForecast).toBe('110000.00');
      // Expected: 100000 * 0.9 + 50000 * 0.75 = 127500.00
      expect(forecast.expectedForecast).toBe('127500.00');
      // Invariant: Promise is tracked separately, NOT mixed into cash forecast
      expect(forecast.promisedAmount).toBe('25000.00');
    });
  });

  describe('4. What-If Scenario Simulator Unit Tests', () => {
    it('ENG-4: Pure simulation computes projected recovery without mutating state', () => {
      const baseline = {
        expectedForecast: '100000.00',
        promisedAmount: '20000.00',
        currency: 'INR'
      };

      const result = simulateCashRecoveryScenario({
        baselineForecast: baseline,
        collectionRateAdjustmentPercent: 10, // +10%
        delayShiftDays: 0,
        promiseFulfillmentRate: 0.8, // 80% of promises = 16000
        currency: 'INR'
      });

      // 100000 * 1.1 = 110000 + 16000 = 126000.00
      expect(result.simulatedExpectedRecovery).toBe('110000.00');
      expect(result.simulatedPromiseRecovery).toBe('16000.00');
      expect(result.totalProjectedRecovery).toBe('126000.00');
      expect(result.netDeltaAmount).toBe('26000.00');
      expect(result.liquidityImpact).toBe('POSITIVE');
    });
  });

  describe('5. Actionable Recommendations Engine Unit Tests', () => {
    it('ENG-5: Recommends section 138 demand letter for critical risk and follow-up for broken promises', () => {
      const invoice = {
        id: 'inv-rec-1',
        invoice_number: 'INV-2026-9999',
        balance_due: 120000
      };

      const riskAssessment = {
        riskScore: 85,
        factorScores: {
          days_overdue: { actual_days: 75 },
          broken_promises: { broken_count: 2 }
        }
      };

      const recs = generateRecommendations({
        invoice,
        riskAssessment,
        customerName: 'Demo Malnad Agro Traders'
      });

      expect(recs.length).toBeGreaterThanOrEqual(2);
      const types = recs.map((r) => r.recommendation_type);
      expect(types).toContain('follow_up_promise');
      expect(types).toContain('send_demand_letter');
    });
  });

  describe('6. REST API Workflows & Cash Recovery Copilot Endpoints', () => {
    it('API-1: POST /api/v1/intelligence/risk assesses invoice risk and persists record', async () => {
      const invId = 'a1111111-2222-3333-4444-555555555555';
      const custId = 'c1111111-2222-3333-4444-555555555555';

      UpstreamClientService.seedMockCustomer(orgId, {
        id: custId,
        customer_name: 'Demo Cauvery Components (Kavya Hegde)'
      });

      UpstreamClientService.seedMockInvoice(orgId, {
        id: invId,
        customer_id: custId,
        invoice_number: 'INV-2026-0101',
        balance_due: 85000,
        due_date: new Date(Date.now() - 35 * 86400000).toISOString(),
        currency: 'INR'
      });

      const res = await request(app)
        .post('/api/v1/intelligence/risk')
        .set('Authorization', `Bearer ${validToken}`)
        .set('X-Organization-Id', orgId)
        .send({ invoiceId: invId });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.invoice_id).toBe(invId);
      expect(res.body.data.risk_score).toBeGreaterThan(0);
      expect(res.body.data.currency).toBe('INR');
    });

    it('API-2: GET /api/v1/intelligence/forecasts returns cash recovery forecast', async () => {
      const res = await request(app)
        .get('/api/v1/intelligence/forecasts?period=weekly')
        .set('Authorization', `Bearer ${validToken}`)
        .set('X-Organization-Id', orgId);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.forecast_period).toBe('weekly');
      expect(res.body.data.currency).toBe('INR');
      expect(res.body.data.conservative_forecast).toBeDefined();
    });

    it('API-3: POST /api/v1/intelligence/forecasts/simulate runs scenario without changing DB', async () => {
      const res = await request(app)
        .post('/api/v1/intelligence/forecasts/simulate')
        .set('Authorization', `Bearer ${validToken}`)
        .set('X-Organization-Id', orgId)
        .send({
          collection_rate_adjustment_percent: 15,
          delay_shift_days: 10,
          promise_fulfillment_rate: 0.9
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalProjectedRecovery).toBeDefined();
      expect(res.body.data.netDeltaAmount).toBeDefined();
    });

    it('API-4: POST /api/v1/intelligence/copilot/inquire answers grounded questions with Indian context', async () => {
      const res = await request(app)
        .post('/api/v1/intelligence/copilot/inquire')
        .set('Authorization', `Bearer ${validToken}`)
        .set('X-Organization-Id', orgId)
        .send({
          message: 'What is our expected cash recovery this week?'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.reply).toContain('Expected Cash Recovery');
      expect(res.body.data.conversationId).toBeDefined();
      expect(res.body.data.suggestedFollowUps.length).toBeGreaterThan(0);
    });

    it('API-5: GET /api/v1/intelligence/dashboard aggregates KPIs and portfolio risk', async () => {
      const res = await request(app)
        .get('/api/v1/intelligence/dashboard')
        .set('Authorization', `Bearer ${validToken}`)
        .set('X-Organization-Id', orgId);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.kpis).toBeDefined();
      expect(res.body.data.kpis.confidenceScore).toBeDefined();
    });
  });
});
