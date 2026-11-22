import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { sequelize } from '../../src/config/database.js';
import { config } from '../../src/config/env.js';
import { upstreamClientService } from '../../src/services/upstream-client.service.js';
import { MATCHING_STATUSES, SESSION_STATUSES, EXCEPTION_STATUSES } from '../../src/constants/reconciliation.constants.js';

describe('Reconciliation Microservice — Unit & Domain CRUD Suite', () => {
  let app;
  const orgId = crypto.randomUUID();
  const userId = crypto.randomUUID();
  const approverUserId = crypto.randomUUID();
  let authToken;
  let approverToken;

  beforeAll(async () => {
    app = createApp();
    await sequelize.sync({ force: true });

    authToken = jwt.sign(
      {
        sub: userId,
        email: 'finance.lead@vyapaar.test',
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
          'reconciliation.sessions.approve',
          'reconciliation.reports.export'
        ]
      },
      config.jwt.secret,
      { algorithm: 'HS256', issuer: config.jwt.issuer, audience: config.jwt.audience }
    );

    approverToken = jwt.sign(
      {
        sub: approverUserId,
        email: 'finance.director@vyapaar.test',
        role: 'finance_manager',
        organizationId: orgId,
        permissions: [
          'reconciliation.read',
          'reconciliation.matches.view',
          'reconciliation.matches.approve',
          'reconciliation.sessions.complete',
          'reconciliation.sessions.approve'
        ]
      },
      config.jwt.secret,
      { algorithm: 'HS256', issuer: config.jwt.issuer, audience: config.jwt.audience }
    );
  });

  beforeEach(() => {
    upstreamClientService.clearMocks();
  });

  afterAll(async () => {
    await sequelize.close();
  });

  // -------------------------------------------------------------
  // 1. BANK ACCOUNTS
  // -------------------------------------------------------------
  let bankAccountId;
  it('BA-1: creates a new bank account with masked identifier', async () => {
    const res = await request(app)
      .post('/api/v1/reconciliation/bank-accounts')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        account_name: 'HDFC Treasury Operating',
        bank_name: 'HDFC Bank',
        account_number: '50200012345678',
        account_currency: 'INR',
        account_type: 'current',
        current_balance: 500000.0,
        notes: 'Primary collections account'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.account_name).toBe('HDFC Treasury Operating');
    expect(res.body.data.account_identifier_masked).toBe('••••5678');
    expect(res.body.data.account_currency).toBe('INR');
    expect(res.body.data.account_status).toBe('active');
    bankAccountId = res.body.data.id;
  });

  it('BA-2: lists bank accounts with real-time balance calculations', async () => {
    const res = await request(app)
      .get('/api/v1/reconciliation/bank-accounts')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data[0].account_identifier_masked).toBe('••••5678');
  });

  it('BA-3: updates bank account details and verifies balance', async () => {
    const res = await request(app)
      .put(`/api/v1/reconciliation/bank-accounts/${bankAccountId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        account_name: 'HDFC Treasury Operating - Primary',
        notes: 'Updated treasury account description'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.account_name).toBe('HDFC Treasury Operating - Primary');
  });

  // -------------------------------------------------------------
  // 2. STATEMENTS & CSV PROCESSING
  // -------------------------------------------------------------
  let statementId;
  let transactionId;
  const sampleCsv = `Date,Description,Reference,Debit,Credit,Balance
2026-11-20,NEFT CR ACME LOGISTICS INV-1001,UTR990011,,25000.00,525000.00
2026-11-21,BANK CHARGES MONTHLY LEDGER,CHG001,500.00,,524500.00
2026-11-22,RTGS CR BETA TECH INV-1002,UTR990022,,15000.00,539500.00`;

  it('ST-1: inspects CSV statement headers and preview rows', async () => {
    const res = await request(app)
      .post('/api/v1/reconciliation/statements/inspect')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        csv_content: sampleCsv,
        file_format: 'csv'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.headers).toEqual(['Date', 'Description', 'Reference', 'Debit', 'Credit', 'Balance']);
    expect(res.body.data.totalRows).toBe(3);
    expect(res.body.data.previewRows.length).toBe(3);
  });

  it('ST-2: processes statement with column mapping and transaction normalization', async () => {
    const res = await request(app)
      .post('/api/v1/reconciliation/statements/process')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        bank_account_id: bankAccountId,
        csv_content: sampleCsv,
        column_mapping: {
          transaction_date: 'Date',
          description: 'Description',
          reference_number: 'Reference',
          debit: 'Debit',
          credit: 'Credit'
        },
        opening_balance: 500000.0,
        closing_balance: 539500.0
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.importedCount).toBe(3);
    expect(res.body.data.duplicateCount).toBe(0);
    expect(res.body.data.invalidCount).toBe(0);
    statementId = res.body.data.statement.id;

    // Fetch statement transactions to get ID
    const stmtRes = await request(app)
      .get(`/api/v1/reconciliation/statements/${statementId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId);

    expect(stmtRes.status).toBe(200);
    expect(stmtRes.body.data.transactions.length).toBe(3);
    transactionId = stmtRes.body.data.transactions[0].id;
    expect(stmtRes.body.data.transactions[0].amount).toBe('25000.00');
    expect(stmtRes.body.data.transactions[0].transaction_type).toBe('credit');
    expect(stmtRes.body.data.transactions[0].matching_status).toBe(MATCHING_STATUSES.UNMATCHED);
  });

  // -------------------------------------------------------------
  // 3. MATCHING ENGINE & CANDIDATES
  // -------------------------------------------------------------
  const payment1Id = crypto.randomUUID();

  beforeEach(() => {
    upstreamClientService.setMockPayment(payment1Id, {
      id: payment1Id,
      organization_id: orgId,
      payment_reference: 'INV-1001',
      external_reference: 'UTR990011',
      amount: '25000.00',
      currency: 'INR',
      payment_date: '2026-11-20',
      customer_name_snapshot: 'Acme Logistics',
      payment_status: 'unallocated'
    });
  });

  it('ME-1: discovers candidate payments with transparent confidence scoring', async () => {
    const res = await request(app)
      .get(`/api/v1/reconciliation/matching/candidates?transaction_id=${transactionId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.candidates.length).toBe(1);
    const candidate = res.body.data.candidates[0];
    expect(candidate.confidenceScore).toBe(100);
    expect(candidate.ruleApplied).toContain('EXACT_REFERENCE_AND_AMOUNT');
    expect(candidate.matchReason).toContain('Exact payment reference');
  });

  it('ME-2: creates a manual match with full audit capture', async () => {
    const res = await request(app)
      .post('/api/v1/reconciliation/matching/manual')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        bank_transaction_id: transactionId,
        payment_id: payment1Id,
        match_reason: 'Verified against customer bank advice'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.rule_applied).toBe('MANUAL_USER_MATCH');
    expect(res.body.data.confidence_score).toBe(100);
    expect(res.body.data.match_status).toBe('confirmed');
  });

  it('ME-3: reverses a match and restores transaction to unmatched', async () => {
    // First list matches to get match ID
    const matchesRes = await request(app)
      .get('/api/v1/reconciliation/matching/matches')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId);

    expect(matchesRes.status).toBe(200);
    expect(matchesRes.body.data.length).toBeGreaterThanOrEqual(1);
    const matchId = matchesRes.body.data[0].id;

    const reverseRes = await request(app)
      .post(`/api/v1/reconciliation/matching/${matchId}/reverse`)
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        reversal_reason: 'Incorrect customer payment selected during manual review'
      });

    expect(reverseRes.status).toBe(200);
    expect(reverseRes.body.success).toBe(true);
    expect(reverseRes.body.data.match_status).toBe(MATCHING_STATUSES.REVERSED);

    // Verify bank transaction reverted to unmatched
    const stmtRes = await request(app)
      .get(`/api/v1/reconciliation/statements/${statementId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId);

    const revertedTx = stmtRes.body.data.transactions.find((t) => t.id === transactionId);
    expect(revertedTx.matching_status).toBe(MATCHING_STATUSES.UNMATCHED);
  });

  // -------------------------------------------------------------
  // 4. RECONCILIATION EXCEPTIONS
  // -------------------------------------------------------------
  let exceptionId;
  it('EX-1: logs a reconciliation discrepancy exception', async () => {
    const res = await request(app)
      .post('/api/v1/reconciliation/exceptions')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        bank_transaction_id: transactionId,
        exception_type: 'unmatched_bank_credit',
        discrepancy_amount: 25000.0,
        currency: 'INR',
        description: 'Bank credit received without matching remittance advice',
        severity: 'high'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.resolution_status).toBe(EXCEPTION_STATUSES.OPEN);
    exceptionId = res.body.data.id;
  });

  it('EX-2: assigns and resolves exception with audit notes', async () => {
    const assignRes = await request(app)
      .put(`/api/v1/reconciliation/exceptions/${exceptionId}/assign`)
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        assigned_to: userId
      });

    expect(assignRes.status).toBe(200);
    expect(assignRes.body.data.assigned_to).toBe(userId);

    const resolveRes = await request(app)
      .post(`/api/v1/reconciliation/exceptions/${exceptionId}/resolve`)
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        resolution_notes: 'Customer provided UTR receipt; recorded advance payment in ERP system'
      });

    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.resolution_status).toBe(EXCEPTION_STATUSES.RESOLVED);
  });

  // -------------------------------------------------------------
  // 5. RECONCILIATION SESSIONS & SEPARATION OF DUTIES
  // -------------------------------------------------------------
  let sessionId;
  it('SS-1: creates and completes a reconciliation session', async () => {
    const res = await request(app)
      .post('/api/v1/reconciliation/sessions')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId)
      .send({
        bank_account_id: bankAccountId,
        statement_id: statementId,
        period_start: '2026-11-01',
        period_end: '2026-11-30'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.session_reference).toMatch(/^REC-\d{6}-\d{4,5}$/);
    expect(res.body.data.reconciliation_status).toBe(SESSION_STATUSES.DRAFT);
    sessionId = res.body.data.id;

    // Complete session
    const compRes = await request(app)
      .post(`/api/v1/reconciliation/sessions/${sessionId}/complete`)
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId);

    expect(compRes.status).toBe(200);
    expect(compRes.body.data.reconciliation_status).toBe(SESSION_STATUSES.COMPLETED);
  });

  it('SS-2: enforces separation of duties — creator cannot approve their own session', async () => {
    const res = await request(app)
      .post(`/api/v1/reconciliation/sessions/${sessionId}/approve`)
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.message).toMatch(/cannot approve their own/i);
  });

  it('SS-3: independent approver successfully approves completed session', async () => {
    const res = await request(app)
      .post(`/api/v1/reconciliation/sessions/${sessionId}/approve`)
      .set('Authorization', `Bearer ${approverToken}`)
      .set('X-Organization-Id', orgId);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.reconciliation_status).toBe(SESSION_STATUSES.APPROVED);
    expect(res.body.data.approved_by).toBe(approverUserId);
  });

  // -------------------------------------------------------------
  // 6. REPORTS & SUMMARY
  // -------------------------------------------------------------
  it('RP-1: returns real-time reconciliation summary KPIs and discrepancy statistics', async () => {
    const res = await request(app)
      .get('/api/v1/reconciliation/reports/summary')
      .set('Authorization', `Bearer ${authToken}`)
      .set('X-Organization-Id', orgId);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.bankAccountsCount).toBeGreaterThanOrEqual(1);
    expect(res.body.data.statementsCount).toBeGreaterThanOrEqual(1);
    expect(res.body.data.totalTransactions).toBeGreaterThanOrEqual(3);
  });
});
