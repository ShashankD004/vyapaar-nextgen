import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { sequelize, WorkflowTask, OutboxEvent } from '../src/models/index.js';
import { setAccessVerifierForTest } from '../src/services/access-verifier.service.js';
import { setDomainActionExecutorForTest } from '../src/services/domain-action.service.js';
import { handleInboundEvent } from '../src/consumers/workflow.consumer.js';

const app = createApp();
const ORG_KA_1 = randomUUID();
const ORG_KA_2 = randomUUID();
const USER_KAVYA = randomUUID(); // initiator (Kavya Hegde)
const USER_RAGHAVENDRA = randomUUID(); // finance_manager (Raghavendra Gowda)
const USER_SAHANA = randomUUID(); // business_owner (Sahana Murthy)

function signToken(userId, roles = ['finance_manager'], permissions = ['*']) {
  return jwt.sign({ sub: userId, roles, permissions }, env.jwtAccessSecret, {
    issuer: env.jwtIssuer,
    audience: env.jwtAudience,
    expiresIn: '1h'
  });
}

describe('Module 20 — Workflow Microservice Engine, Security & Orchestration Tests', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  beforeEach(async () => {
    setAccessVerifierForTest(async () => ({ allowed: true }));
    setDomainActionExecutorForTest(async ({ actionTarget, entityId }) => ({
      ok: true,
      actionTarget,
      entityId
    }));
  });

  it('WF1: seeds versioned system workflows, pins running instance to v1 when v2 is created, and rejects unsafe condition ops', async () => {
    const tokenKavya = signToken(USER_KAVYA, ['accountant']);
    const tokenRaghav = signToken(USER_RAGHAVENDRA, ['finance_manager']);

    // 1. List system workflows
    const defsRes = await request(app)
      .get('/api/v1/workflows/definitions')
      .set('Authorization', `Bearer ${tokenKavya}`)
      .set('x-organization-id', ORG_KA_1);
    expect(defsRes.status).toBe(200);
    expect(defsRes.body.data.length).toBeGreaterThanOrEqual(5);

    // 2. Reject unsafe condition operator
    const badDefRes = await request(app)
      .post('/api/v1/workflows/definitions')
      .set('Authorization', `Bearer ${tokenRaghav}`)
      .set('x-organization-id', ORG_KA_1)
      .send({
        code: 'unsafe_rule',
        name: 'Unsafe Rule',
        steps: [
          {
            stepKey: 's1',
            stepName: 'Step 1',
            stepType: 'approval',
            condition: { op: 'eval_js', field: 'amount', value: 'process.exit(1)' }
          }
        ]
      });
    expect(badDefRes.status).toBe(400);

    // 3. Start credit_note_approval v1 for Namma Industrial Supplies (INR 75,000 -> triggers both approval steps)
    const startRes = await request(app)
      .post('/api/v1/workflows/instances')
      .set('Authorization', `Bearer ${tokenKavya}`)
      .set('x-organization-id', ORG_KA_1)
      .send({
        definitionCode: 'credit_note_approval',
        entityType: 'credit_note',
        entityId: 'cn-namma-001',
        contextPayload: { amount: '75000.00', customerName: 'Namma Industrial Supplies' }
      });
    expect(startRes.status).toBe(201);
    expect(startRes.body.data.definitionVersion).toBe(1);
    expect(startRes.body.data.tasks.length).toBe(1);

    // 4. Publish v2 of credit_note_approval — running instance remains pinned to v1 snapshot
    const v2Res = await request(app)
      .post('/api/v1/workflows/definitions')
      .set('Authorization', `Bearer ${tokenRaghav}`)
      .set('x-organization-id', ORG_KA_1)
      .send({
        code: 'credit_note_approval',
        name: 'Credit Note Approval v2',
        domain: 'credit_notes',
        steps: [{ stepKey: 'only_one_step', stepName: 'Single Step', stepType: 'approval', assignedRole: 'business_owner' }]
      });
    expect(v2Res.status).toBe(201);
    expect(v2Res.body.data.version).toBe(2);

    const instCheck = await request(app)
      .get(`/api/v1/workflows/instances/${startRes.body.data.id}`)
      .set('Authorization', `Bearer ${tokenKavya}`)
      .set('x-organization-id', ORG_KA_1);
    expect(instCheck.body.data.definitionVersion).toBe(1);
    expect(instCheck.body.data.definitionSnapshot.steps.length).toBe(3);
  });

  it('WF2: enforces dual-control separation of duties and decision-time membership/permission revalidation', async () => {
    const tokenKavya = signToken(USER_KAVYA, ['finance_manager']);
    const tokenRaghav = signToken(USER_RAGHAVENDRA, ['finance_manager']);

    const startRes = await request(app)
      .post('/api/v1/workflows/instances')
      .set('Authorization', `Bearer ${tokenKavya}`)
      .set('x-organization-id', ORG_KA_1)
      .send({
        definitionCode: 'invoice_high_value_approval',
        entityType: 'invoice',
        entityId: 'inv-cauvery-101',
        contextPayload: { amount: '120000.00', customerName: 'Cauvery Components' }
      });
    expect(startRes.status).toBe(201);
    const taskId = startRes.body.data.tasks[0].id;

    // Self-approval attempt by initiator Kavya Hegde must fail
    const selfApprove = await request(app)
      .post(`/api/v1/workflows/tasks/${taskId}/approve`)
      .set('Authorization', `Bearer ${tokenKavya}`)
      .set('x-organization-id', ORG_KA_1)
      .send({ comment: 'Trying self approval' });
    expect(selfApprove.status).toBe(403);
    expect(selfApprove.body.error.code).toBe('SELF_APPROVAL_FORBIDDEN');

    // Simulate revoked membership/permission at decision time for Raghavendra Gowda
    setAccessVerifierForTest(async () => ({
      allowed: false,
      reason: 'User membership in organization is no longer active'
    }));

    const revokedAttempt = await request(app)
      .post(`/api/v1/workflows/tasks/${taskId}/approve`)
      .set('Authorization', `Bearer ${tokenRaghav}`)
      .set('x-organization-id', ORG_KA_1)
      .send({ comment: 'Approved' });
    expect(revokedAttempt.status).toBe(403);
    expect(revokedAttempt.body.error.code).toBe('DECISION_ACCESS_DENIED');
  });

  it('WF3: supports parallel approvals quorum, executes downstream domain action, and marks failed cleanly on adapter error', async () => {
    const tokenKavya = signToken(USER_KAVYA, ['accountant']);
    const tokenRaghav = signToken(USER_RAGHAVENDRA, ['finance_manager']);
    const tokenSahana = signToken(USER_SAHANA, ['business_owner']);

    const executedTargets = [];
    setDomainActionExecutorForTest(async ({ actionTarget, entityId }) => {
      executedTargets.push({ actionTarget, entityId });
      return { reversed: true };
    });

    const startRes = await request(app)
      .post('/api/v1/workflows/instances')
      .set('Authorization', `Bearer ${tokenKavya}`)
      .set('x-organization-id', ORG_KA_1)
      .send({
        definitionCode: 'payment_reversal_approval',
        entityType: 'payment',
        entityId: 'pay-sahyadri-55',
        contextPayload: { amount: '45000.00', customerName: 'Sahyadri Engineering' }
      });
    expect(startRes.status).toBe(201);
    expect(startRes.body.data.tasks.length).toBe(2);

    // First parallel approval keeps instance running
    const t1 = startRes.body.data.tasks[0].id;
    const t2 = startRes.body.data.tasks[1].id;
    const res1 = await request(app)
      .post(`/api/v1/workflows/tasks/${t1}/approve`)
      .set('Authorization', `Bearer ${tokenRaghav}`)
      .set('x-organization-id', ORG_KA_1)
      .send({ comment: 'Finance verified' });
    expect(res1.status).toBe(200);
    expect(res1.body.data.status).toBe('running');

    // Second parallel approval completes quorum and triggers payments.reverse domain action
    const res2 = await request(app)
      .post(`/api/v1/workflows/tasks/${t2}/approve`)
      .set('Authorization', `Bearer ${tokenSahana}`)
      .set('x-organization-id', ORG_KA_1)
      .send({ comment: 'Executive sign-off' });
    expect(res2.status).toBe(200);
    expect(res2.body.data.status).toBe('completed');
    expect(executedTargets).toEqual([{ actionTarget: 'payments.reverse', entityId: 'pay-sahyadri-55' }]);

    // Domain action failure marks instance failed cleanly
    setDomainActionExecutorForTest(async () => {
      throw new Error('Upstream invoices service returned 409');
    });
    const failStart = await request(app)
      .post('/api/v1/workflows/instances')
      .set('Authorization', `Bearer ${tokenKavya}`)
      .set('x-organization-id', ORG_KA_1)
      .send({
        definitionCode: 'invoice_high_value_approval',
        entityType: 'invoice',
        entityId: 'inv-fail-99',
        contextPayload: { amount: '90000.00' }
      });
    const failTaskId = failStart.body.data.tasks[0].id;
    const failApprove = await request(app)
      .post(`/api/v1/workflows/tasks/${failTaskId}/approve`)
      .set('Authorization', `Bearer ${tokenRaghav}`)
      .set('x-organization-id', ORG_KA_1)
      .send({ comment: 'Approve despite upstream error' });
    expect(failApprove.status).toBe(200);
    expect(failApprove.body.data.status).toBe('failed');
    expect(failApprove.body.data.errorMessage).toContain('409');
  });

  it('WF4: escalates overdue SLA tasks, enforces tenant isolation, and deduplicates inbound RabbitMQ events', async () => {
    const tokenKavya = signToken(USER_KAVYA, ['accountant']);
    const tokenRaghav = signToken(USER_RAGHAVENDRA, ['finance_manager']);
    const tokenOrg2 = signToken(USER_SAHANA, ['business_owner']);

    const startRes = await request(app)
      .post('/api/v1/workflows/instances')
      .set('Authorization', `Bearer ${tokenKavya}`)
      .set('x-organization-id', ORG_KA_1)
      .send({
        definitionCode: 'collections_escalation_approval',
        entityType: 'collection_case',
        entityId: 'col-malnad-12',
        contextPayload: { customerName: 'Malnad Agro Traders' }
      });
    expect(startRes.status).toBe(201);
    const taskId = startRes.body.data.tasks[0].id;

    // Cross-tenant access to Org 1 instance from Org 2 is blocked
    const crossTenant = await request(app)
      .get(`/api/v1/workflows/instances/${startRes.body.data.id}`)
      .set('Authorization', `Bearer ${tokenOrg2}`)
      .set('x-organization-id', ORG_KA_2);
    expect(crossTenant.status).toBe(404);

    // Backdate dueAt to trigger SLA escalation
    await WorkflowTask.update(
      { dueAt: new Date(Date.now() - 3600 * 1000) },
      { where: { id: taskId } }
    );

    const escRes = await request(app)
      .post('/api/v1/workflows/escalate-overdue')
      .set('Authorization', `Bearer ${tokenRaghav}`)
      .set('x-organization-id', ORG_KA_1);
    expect(escRes.status).toBe(200);
    expect(escRes.body.data.escalatedCount).toBeGreaterThanOrEqual(1);

    // Inbound event idempotency check
    const evtId = randomUUID();
    const envelope = {
      id: evtId,
      type: 'credit_note.submitted.v1',
      data: {
        organizationId: ORG_KA_1,
        creditNoteId: 'cn-event-777',
        amount: '15000.00',
        submittedBy: USER_KAVYA
      }
    };
    const first = await handleInboundEvent(envelope);
    const second = await handleInboundEvent(envelope);
    expect(first.processed).toBe(true);
    expect(second.duplicate).toBe(true);

    const outboxCount = await OutboxEvent.count({ where: { organizationId: ORG_KA_1 } });
    expect(outboxCount).toBeGreaterThan(0);
  });
});
