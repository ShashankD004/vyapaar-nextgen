# Vyapaar NextGEN — Collections Microservice

**Module 10: Collections Intelligence & Intelligent Cash Recovery**

The Collections Microservice provides enterprise-grade B2B receivables management, explainable prioritization scoring, automated dunning rules, promise-to-pay tracking, dispute resolution workflows, task scheduling, and receivables aging analysis.

---

## 1. Core Architecture & Capabilities

1. **Receivables Aging Analysis Engine**:
   - Classifies customer receivables into 6 strict buckets: `not_yet_due`, `1_30`, `31_60`, `61_90`, `91_120`, `over_120`.
   - Strict currency segregation (no cross-currency arithmetic).
   - Exact decimal precision using `@vyapaar/shared` money utilities.

2. **Explainable Prioritization Scoring Engine**:
   - Transparent, deterministic 0–100 risk and urgency score.
   - 6 factor scoring weights:
     - Days Overdue: 0–25 points
     - Outstanding Amount: 0–20 points
     - Broken Promises: 0–20 points
     - Payment History: 0–15 points
     - Recency of Activity: 0–10 points
     - Active Disputes: 0–10 points
   - Deterministic priority bands: `critical` (80–100), `high` (60–79), `medium` (40–59), `low` (0–39).

3. **Promise-to-Pay Lifecycle**:
   - States: `pending`, `fulfilled`, `partially_fulfilled`, `broken`, `cancelled`.
   - Invariant: A promise is never a payment; never reduces invoice balances upon creation.
   - Automated evaluation strictly against authoritative payment allocations from Payments Service.

4. **Structured Billing Dispute Workflow**:
   - Dispute reasons: `incorrect_amount`, `incorrect_tax`, `duplicate_invoice`, `goods_not_received`, `damaged_goods`, `pricing_discrepancy`, `terms_dispute`, `other`.
   - Resolution outcomes: `upheld`, `denied`, `partially_upheld`, `withdrawn`.
   - Invariant: Does not alter issued invoices or reverse payments directly; records audit reason.

5. **Automated Collection Rules Engine**:
   - Rule types: `overdue_reminder`, `broken_promise_escalation`, `dispute_followup`, `auto_case_creation`, `task_generation`.
   - Idempotency key tracking to avoid duplicate task executions.

6. **Transactional Outbox & Messaging**:
   - Publishes CloudEvents v1.0 specifications to `vyapaar.events.topic` exchange.
   - AMQP consumer handling `payment.allocated.v1`, `payment.created.v1`, `invoice.voided.v1`, `organization.suspended.v1`.

---

## 2. API Endpoints Reference (`/api/v1/collections`)

All endpoints require JWT Bearer token authentication and valid `X-Organization-Id` tenant context.

### Case Management
- `POST /cases` — Open new collection case (`collections.cases.create`)
- `GET /cases` — Query cases with pagination, search, priority band, and status filters (`collections.cases.read`)
- `GET /cases/:id` — Case 360 view with tasks, promises, disputes, history, and timeline (`collections.cases.read`)
- `PATCH /cases/:id` — Update case status, priority, or assignee (`collections.cases.manage`)
- `POST /cases/:id/recalculate-priority` — Recalculate priority score on-demand (`collections.cases.manage`)
- `GET /cases/:id/history` — Audit trail of case state transitions (`collections.cases.read`)

### Promises to Pay
- `POST /cases/:id/promises` — Record new promise to pay (`collections.promises.create`)
- `GET /cases/:id/promises` — List promises for a case (`collections.promises.read`)
- `PATCH /promises/:id/status` — Update promise status (`collections.promises.manage`)
- `POST /promises/:id/evaluate` — Evaluate promise fulfillment against payments (`collections.promises.manage`)

### Billing Disputes
- `POST /cases/:id/disputes` — Raise billing dispute (`collections.disputes.create`)
- `GET /cases/:id/disputes` — List disputes for a case (`collections.disputes.read`)
- `PATCH /disputes/:id/resolve` — Resolve dispute (`collections.disputes.resolve`)

### Tasks & Activities
- `POST /cases/:id/tasks` — Schedule collection task (`collections.tasks.create`)
- `GET /cases/:id/tasks` — List tasks for a case (`collections.tasks.read`)
- `PATCH /tasks/:id` — Update task status or due date (`collections.tasks.manage`)
- `POST /cases/:id/activities` — Log manual communication activity (`collections.cases.manage`)

### Rules Engine & Analytics
- `POST /rules` — Create automation rule (`collections.rules.manage`)
- `GET /rules` — List automation rules (`collections.rules.read`)
- `POST /rules/execute` — Trigger automated rule evaluation (`collections.rules.execute`)
- `GET /analytics/aging` — Compute receivables aging analysis (`collections.analytics.read`)
- `GET /analytics/dashboard` — Aggregated collection KPIs & portfolio summary (`collections.analytics.read`)

---

## 3. Database Schema (10 Tables)

- `collection_cases`
- `collection_tasks`
- `collection_activities`
- `collection_promises`
- `collection_disputes`
- `collection_rules`
- `collection_rule_executions`
- `collection_case_history`
- `collection_sequences`
- `outbox_events`
- `processed_events`

---

## 4. Local Execution & Testing

```bash
# Run database migrations
npm run migrate:collections

# Start in development mode with file watching
npm run dev:collections

# Run test suite (Vitest)
npm --prefix "apps/api/services/collections" test
```
