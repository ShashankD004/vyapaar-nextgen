import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { runMigrations } from '../../src/config/migrate.js';
import { config } from '../../src/config/env.js';
import { upstreamClient } from '../../src/services/upstream-client.service.js';
import { AgingEngine } from '../../src/rules/aging-engine.js';
import { PrioritizationEngine } from '../../src/rules/prioritization-engine.js';
import { PromiseEngine } from '../../src/rules/promise-engine.js';

describe('Collections Microservice — Comprehensive Unit & Business Logic Tests', () => {
  let app;
  const orgId = '11111111-1111-4111-8111-111111111111';
  const customerId = '22222222-2222-4222-8222-222222222222';
  const invoiceId = '33333333-3333-4333-8333-333333333333';
  const userId = '44444444-4444-4444-8444-444444444444';

  const validToken = jwt.sign(
    {
      sub: userId,
      email: 'collector@vyapaar.test',
      organizationId: orgId,
      permissions: [
        'collections.read',
        'collections.cases.create',
        'collections.cases.update',
        'collections.cases.assign',
        'collections.cases.close',
        'collections.tasks.create',
        'collections.tasks.update',
        'collections.promises.create',
        'collections.promises.manage',
        'collections.disputes.create',
        'collections.disputes.manage',
        'collections.rules.manage',
        'collections.reports.view'
      ]
    },
    config.jwt.secret,
    { issuer: config.jwt.issuer, audience: config.jwt.audience }
  );

  beforeAll(async () => {
    await runMigrations();
    app = createApp();
  });

  beforeEach(async () => {
    upstreamClient.clearMocks();
    upstreamClient.setMockCustomer(customerId, {
      id: customerId,
      organization_id: orgId,
      customer_name: 'Acme Enterprises'
    });
    upstreamClient.setMockInvoice(invoiceId, {
      id: invoiceId,
      organization_id: orgId,
      customer_id: customerId,
      invoice_number: 'INV-202611-0001',
      grand_total: '100000.00',
      balance_due: '75000.00',
      currency: 'INR',
      status: 'issued',
      issue_date: '2026-10-01',
      due_date: '2026-10-31'
    });
  });

  it('AE-1: AgingEngine calculates accurate overdue buckets and exact currency totals', () => {
    const invoices = [
      { id: '1', balance_due: '10000.00', grand_total: '10000.00', status: 'issued', currency: 'INR', due_date: '2026-11-20' },
      { id: '2', balance_due: '20000.00', grand_total: '20000.00', status: 'issued', currency: 'INR', due_date: '2026-10-15' },
      { id: '3', balance_due: '0.00', grand_total: '15000.00', status: 'paid', currency: 'INR', due_date: '2026-09-01' }
    ];

    const asOf = new Date('2026-11-23');
    const result = AgingEngine.analyzeReceivables(invoices, asOf);
    expect(result.totalCurrencies).toBe(1);
    expect(result.reports.INR.totalOutstanding).toBe('30000.00');
    expect(result.reports.INR.eligibleInvoiceCount).toBe(2);
    expect(result.reports.INR.buckets['1_30'].count).toBe(1);
    expect(result.reports.INR.buckets['31_60'].count).toBe(1);
  });

  it('PE-1: PrioritizationEngine yields deterministic scores and explainable factors', () => {
    const priority = PrioritizationEngine.calculatePriority({
      daysOverdue: 65,
      outstandingAmount: '350000.00',
      brokenPromisesCount: 2,
      paymentHistoryScore: 10,
      daysSinceLastActivity: 16,
      activeDisputesCount: 1
    });

    expect(priority.score).toBeGreaterThanOrEqual(75);
    expect(priority.priority).toBe('critical');
    expect(priority.factors.length).toBe(6);
    expect(priority.explanation).toContain('CRITICAL priority assigned');
  });

  it('PR-1: PromiseEngine correctly evaluates fulfilled, partial, and broken promises', () => {
    const promise = {
      promised_amount: '50000.00',
      currency: 'INR',
      promised_payment_date: '2026-11-20',
      received_at: '2026-11-10T00:00:00Z'
    };

    // Case 1: Fulfilled
    const historyFulfilled = {
      allocations: [
        { allocated_amount: '50000.00', allocation_status: 'active', allocated_at: '2026-11-15T00:00:00Z' }
      ]
    };
    const res1 = PromiseEngine.evaluatePromise(promise, historyFulfilled, new Date('2026-11-23'));
    expect(res1.status).toBe('fulfilled');

    // Case 2: Broken
    const historyEmpty = { allocations: [] };
    const res2 = PromiseEngine.evaluatePromise(promise, historyEmpty, new Date('2026-11-23'));
    expect(res2.status).toBe('broken');

    // Case 3: Partial past deadline
    const historyPartial = {
      allocations: [
        { allocated_amount: '20000.00', allocation_status: 'active', allocated_at: '2026-11-15T00:00:00Z' }
      ]
    };
    const res3 = PromiseEngine.evaluatePromise(promise, historyPartial, new Date('2026-11-23'));
    expect(res3.status).toBe('partially_fulfilled');
  });

  it('API-1: POST /api/v1/collections/cases creates a valid collection case with sequential reference', async () => {
    const res = await request(app)
      .post('/api/v1/collections/cases')
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        customerId,
        invoiceId,
        notes: 'Priority invoice recovery'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.case_reference).toMatch(/^CAS-\d{6}-\d{5}$/);
    expect(res.body.data.customer_id).toBe(customerId);
    expect(res.body.data.case_status).toBe('open');
  });

  it('API-2: Prevents creating duplicate active case for same scope', async () => {
    const res = await request(app)
      .post('/api/v1/collections/cases')
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        customerId,
        invoiceId
      });

    expect(res.status).toBe(409);
    expect(res.body.error.message).toContain('active collection case already exists');
  });

  it('API-3: PATCH /api/v1/collections/cases/:id/assign assigns collector and updates status', async () => {
    const casesRes = await request(app)
      .get('/api/v1/collections/cases')
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId);

    const caseId = casesRes.body.data[0].id;
    const collectorId = '55555555-5555-4555-8555-555555555555';

    const res = await request(app)
      .patch(`/api/v1/collections/cases/${caseId}/assign`)
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        collectorId,
        collectorName: 'Sarah Jenkins'
      });

    expect(res.status).toBe(200);
    expect(res.body.data.assigned_collector_id).toBe(collectorId);
    expect(res.body.data.case_status).toBe('assigned');
  });

  it('API-4: POST /api/v1/collections/tasks creates a recovery task linked to case', async () => {
    const casesRes = await request(app)
      .get('/api/v1/collections/cases')
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId);

    const caseId = casesRes.body.data[0].id;

    const res = await request(app)
      .post('/api/v1/collections/tasks')
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        caseId,
        taskTitle: 'Conduct follow-up phone call',
        dueAt: '2026-11-25T10:00:00Z',
        priority: 'high'
      });

    expect(res.status).toBe(201);
    expect(res.body.data.task_title).toBe('Conduct follow-up phone call');
    expect(res.body.data.task_status).toBe('pending');
  });

  it('API-5: POST /api/v1/collections/tasks/:id/complete and cancel work properly', async () => {
    const tasksRes = await request(app)
      .get('/api/v1/collections/tasks')
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId);

    const taskId = tasksRes.body.data[0].id;

    const completeRes = await request(app)
      .post(`/api/v1/collections/tasks/${taskId}/complete`)
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId);

    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.task_status).toBe('completed');
    expect(completeRes.body.data.completed_at).toBeDefined();

    // Cannot cancel completed task
    const cancelRes = await request(app)
      .post(`/api/v1/collections/tasks/${taskId}/cancel`)
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId);

    expect(cancelRes.status).toBe(400);
  });

  it('API-6: POST /api/v1/collections/cases/:id/activities logs customer interaction', async () => {
    const casesRes = await request(app)
      .get('/api/v1/collections/cases')
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId);

    const caseId = casesRes.body.data[0].id;

    const res = await request(app)
      .post(`/api/v1/collections/cases/${caseId}/activities`)
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        activityType: 'phone_call',
        channel: 'phone',
        subject: 'Debtor Call with CFO',
        description: 'Spoke with client CFO regarding overdue invoice',
        outcome: 'CFO agreed to schedule payment'
      });

    expect(res.status).toBe(201);
    expect(res.body.data.subject).toBe('Debtor Call with CFO');

    const listRes = await request(app)
      .get(`/api/v1/collections/cases/${caseId}/activities`)
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('API-7: POST /api/v1/collections/promises records payment promise and validates against invoice balance', async () => {
    const casesRes = await request(app)
      .get('/api/v1/collections/cases')
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId);

    const caseId = casesRes.body.data[0].id;

    // Fails if promise exceeds balance
    const invalidRes = await request(app)
      .post('/api/v1/collections/promises')
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        caseId,
        invoiceId,
        promisedAmount: '90000.00', // balance is 75000.00
        promisedPaymentDate: '2026-11-28'
      });
    expect(invalidRes.status).toBe(400);

    // Valid promise
    const res = await request(app)
      .post('/api/v1/collections/promises')
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        caseId,
        invoiceId,
        promisedAmount: '50000.00',
        promisedPaymentDate: '2026-11-28'
      });

    expect(res.status).toBe(201);
    expect(res.body.data.promised_amount).toBe('50000.00');
    expect(res.body.data.promise_status).toBe('pending');
  });

  it('API-8: POST /api/v1/collections/promises/:id/cancel cancels active promise', async () => {
    const promisesRes = await request(app)
      .get('/api/v1/collections/promises')
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId);

    const promiseId = promisesRes.body.data[0].id;

    const res = await request(app)
      .post(`/api/v1/collections/promises/${promiseId}/cancel`)
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId)
      .send({ reason: 'Client requested reschedule' });

    expect(res.status).toBe(200);
    expect(res.body.data.promise_status).toBe('cancelled');
  });

  it('API-9: POST /api/v1/collections/disputes logs dispute and flags case as disputed', async () => {
    const casesRes = await request(app)
      .get('/api/v1/collections/cases')
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId);

    const caseId = casesRes.body.data[0].id;

    const res = await request(app)
      .post('/api/v1/collections/disputes')
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        caseId,
        invoiceId,
        disputeType: 'incorrect_amount',
        description: 'Client disputes line item tax rate',
        disputeAmount: '12000.00'
      });

    expect(res.status).toBe(201);
    expect(res.body.data.dispute_reference).toMatch(/^DIS-\d{6}-\d{5}$/);
    expect(res.body.data.dispute_status).toBe('open');

    // Resolve dispute
    const resolveRes = await request(app)
      .post(`/api/v1/collections/disputes/${res.body.data.id}/resolve`)
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        resolutionNotes: 'Tax credit verified and applied',
        resolutionOutcome: 'upheld'
      });

    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.dispute_status).toBe('resolved');
  });

  it('API-10: POST /api/v1/collections/rules creates and executes automated recovery workflow', async () => {
    const ruleRes = await request(app)
      .post('/api/v1/collections/rules')
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        ruleName: 'Overdue 7-Day Reminder Rule',
        ruleType: 'overdue_days_task',
        triggerConfiguration: { daysOverdue: 7 },
        actionConfiguration: { title: 'Auto 7-day follow-up', priority: 'high' }
      });

    expect(ruleRes.status).toBe(201);
    const ruleId = ruleRes.body.data.id;

    // Execute rule
    const execRes = await request(app)
      .post(`/api/v1/collections/rules/${ruleId}/execute`)
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId);

    expect(execRes.status).toBe(200);
    expect(execRes.body.data.success).toBe(true);
  });

  it('API-11: POST /api/v1/collections/cases/:id/close formally closes resolved case', async () => {
    const casesRes = await request(app)
      .get('/api/v1/collections/cases')
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId);

    const caseId = casesRes.body.data[0].id;

    const res = await request(app)
      .post(`/api/v1/collections/cases/${caseId}/close`)
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId)
      .send({ reason: 'All receivables settled or adjusted' });

    expect(res.status).toBe(200);
    expect(res.body.data.case_status).toBe('closed');
    expect(res.body.data.closed_at).toBeDefined();

    // Cannot close again
    const recloseRes = await request(app)
      .post(`/api/v1/collections/cases/${caseId}/close`)
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId)
      .send({ reason: 'Attempt duplicate closure' });

    expect(recloseRes.status).toBe(400);
  });

  it('API-12: GET /api/v1/collections/dashboard and /aging return accurate recovery data', async () => {
    const dashRes = await request(app)
      .get('/api/v1/collections/dashboard')
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId);

    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.kpis).toBeDefined();

    const agingRes = await request(app)
      .get('/api/v1/collections/aging')
      .set('Authorization', `Bearer ${validToken}`)
      .set('X-Organization-Id', orgId);

    expect(agingRes.status).toBe(200);
    expect(agingRes.body.data.asOfDate).toBeDefined();
  });
});
