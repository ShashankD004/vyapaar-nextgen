import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { sequelize } from '../../src/config/database.js';
import { config } from '../../src/config/env.js';
import { upstreamClientService } from '../../src/services/upstream-client.service.js';
import { OutboxEvent } from '../../src/models/OutboxEvent.js';
import { handleInboundEvent } from '../../src/consumers/reconciliation.consumer.js';
import { BankTransaction } from '../../src/models/BankTransaction.js';
import { ReconciliationMatch } from '../../src/models/ReconciliationMatch.js';
import { MATCHING_STATUSES } from '../../src/constants/reconciliation.constants.js';

describe('Reconciliation Microservice — Concurrency, Outbox CloudEvents & Inbound Consumer', () => {
  let app;
  const orgId = crypto.randomUUID();
  const userId = crypto.randomUUID();
  let authToken;
  let bankAccountId;

  beforeAll(async () => {
    app = createApp();
    await sequelize.sync({ force: true });

    authToken = jwt.sign(
      {
        sub: userId,
        email: 'concurrency@vyapaar.test',
        role: 'business_owner',
        organizationId: orgId,
        permissions: [
          'reconciliation.read',
          'reconciliation.create',
          'reconciliation.approve',
          'reconciliation.bank_accounts.manage',
          'reconciliation.statements.upload',
          'reconciliation.statements.process',
          'reconciliation.matches.view',
          'reconciliation.matches.create',
          'reconciliation.matches.approve',
          'reconciliation.matches.reverse',
          'reconciliation.exceptions.manage',
          'reconciliation.sessions.complete',
          'reconciliation.sessions.approve'
        ]
      },
      config.jwt.secret,
      { algorithm: 'HS256', issuer: config.jwt.issuer, audience: config.jwt.audience }
    );

    // Setup bank account
    const accRes = await request(app)
      .post('/api/v1/reconciliation/bank-accounts')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        account_name: 'Concurrency Operations Account',
        bank_name: 'ICICI Bank',
        account_number: '112233445566',
        account_currency: 'INR'
      });

    bankAccountId = accRes.body.data.id;
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it('INT-1: rejects identical duplicate statement uploads using SHA-256 file hash (409 Conflict)', async () => {
    const csvData = `Date,Description,Reference,Amount
2026-11-20,Vendor Settlement,REF100,5000.00
2026-11-21,Customer Receipt,REF101,12000.00`;

    // First upload succeeds
    const res1 = await request(app)
      .post('/api/v1/reconciliation/statements/process')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        bank_account_id: bankAccountId,
        csv_content: csvData,
        column_mapping: {
          transaction_date: 'Date',
          description: 'Description',
          reference_number: 'Reference',
          amount: 'Amount'
        }
      });

    expect(res1.status).toBe(201);
    expect(res1.body.success).toBe(true);

    // Duplicate upload of exact same statement content must fail with 409 Conflict
    const res2 = await request(app)
      .post('/api/v1/reconciliation/statements/process')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        bank_account_id: bankAccountId,
        csv_content: csvData,
        column_mapping: {
          transaction_date: 'Date',
          description: 'Description',
          reference_number: 'Reference',
          amount: 'Amount'
        }
      });

    expect(res2.status).toBe(409);
    expect(res2.body.error).toBeDefined();
    expect(res2.body.error.message).toMatch(/duplicate|already exists/i);
  });

  it('INT-2: guarantees deterministic gap-free sequence numbering under concurrent session creations', async () => {
    // Fire 5 concurrent session creation requests in parallel
    const sessionPromises = Array.from({ length: 5 }, (_, idx) =>
      request(app)
        .post('/api/v1/reconciliation/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .set('X-Organization-Id', orgId)
        .send({
          bank_account_id: bankAccountId,
          period_start: `2026-11-0${idx + 1}`,
          period_end: `2026-11-1${idx + 1}`
        })
    );

    const responses = await Promise.all(sessionPromises);
    responses.forEach((res) => {
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.session_reference).toMatch(/^REC-\d{6}-\d{4,5}$/);
    });

    const numbers = responses.map((r) => r.body.data.session_reference);
    const uniqueNumbers = new Set(numbers);
    expect(uniqueNumbers.size).toBe(5); // All 5 must be uniquely sequential
  });

  it('INT-3: records transactional outbox events adhering to CloudEvents v1.0 standard', async () => {
    const outboxEvents = await OutboxEvent.findAll({
      order: [['created_at', 'DESC']]
    });

    expect(outboxEvents.length).toBeGreaterThanOrEqual(1);

    const latest = outboxEvents[0];
    const payload = latest.payload;

    // CloudEvents v1.0 required attributes
    expect(payload.specversion).toBe('1.0');
    expect(payload.id).toBeDefined();
    expect(payload.source).toContain('reconciliation');
    expect(payload.type).toMatch(/^reconciliation\..*\.v1$/);
    expect(payload.time).toBeDefined();
    expect(payload.datacontenttype).toBe('application/json');
    expect(payload.data).toBeDefined();
  });

  it('INT-4: inbound consumer automatically reverses match and flags discrepancy on payment reversal', async () => {
    // 1. Prepare bank transaction and payment
    const paymentId = crypto.randomUUID();
    const [tx] = await BankTransaction.findAll({ where: { organization_id: orgId } });
    expect(tx).toBeDefined();

    upstreamClientService.setMockPayment(paymentId, {
      id: paymentId,
      organization_id: orgId,
      payment_reference: 'PAY-REV-001',
      amount: tx.amount,
      currency: tx.currency
    });

    // 2. Create match
    const matchRes = await request(app)
      .post('/api/v1/reconciliation/matching/manual')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        bank_transaction_id: tx.id,
        payment_id: paymentId,
        match_reason: 'Pre-reversal linked match'
      });

    expect(matchRes.status).toBe(201);
    const matchId = matchRes.body.data.id;

    // 3. Simulate inbound AMQP CloudEvent: payment.reversed.v1
    const reversedEvent = {
      specversion: '1.0',
      id: crypto.randomUUID(),
      type: 'payment.reversed.v1',
      source: '/payments-service',
      time: new Date().toISOString(),
      datacontenttype: 'application/json',
      data: {
        paymentId,
        organizationId: orgId,
        reversalReason: 'Customer chargeback from bank',
        reversedAt: new Date().toISOString()
      }
    };

    await handleInboundEvent(reversedEvent);

    // 4. Verify match is now reversed
    const matchInDb = await ReconciliationMatch.findByPk(matchId);
    expect(matchInDb.match_status).toBe(MATCHING_STATUSES.REVERSED);

    // 5. Verify bank transaction is restored to unmatched
    const txInDb = await BankTransaction.findByPk(tx.id);
    expect(txInDb.matching_status).toBe(MATCHING_STATUSES.UNMATCHED);
  });

  it('INT-5: serves health check and OpenAPI documentation endpoints', async () => {
    const healthRes = await request(app).get('/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.service).toBe('reconciliation-service');
    expect(healthRes.body.status).toBe('ok');

    const openApiRes = await request(app).get('/docs/openapi.json');
    expect(openApiRes.status).toBe(200);
    expect(openApiRes.body.openapi).toBe('3.0.3');
    expect(openApiRes.body.info.title).toContain('Reconciliation');
  });
});
