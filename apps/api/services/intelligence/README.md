# Vyapaar NextGEN — Cash Recovery Copilot & Intelligence Microservice (Module 12)

## Overview

The **Intelligence Microservice** (`@vyapaar/intelligence`) is an enterprise-grade AI and analytical financial decision-support microservice. It provides explainable invoice delinquency risk scoring, customer payment behavior profiling, cash recovery forecasting, what-if scenario simulation, and a conversational **Cash Recovery Copilot** grounded strictly in verified ledger data.

- **Port**: `4011`
- **Internal Route Prefix**: `/api/v1/intelligence`
- **Default Currency**: `INR` (Strict Currency Isolation enforced)
- **Role Invariant**: Strictly analytical and read-only financial operations. The Copilot and simulator cannot independently mutate balances, create ledger transactions, or write off debt.

---

## Key Capabilities

1. **Explainable 6-Factor Invoice Risk Scoring Engine**:
   - Produces an auditable 0–100 risk score and transparent rationale across 6 independent factors:
     - **Days Overdue** (0–25 pts)
     - **Customer Historical Payment Behavior** (0–20 pts)
     - **Broken Promises Count** (0–20 pts)
     - **Financial Exposure / Outstanding Amount** (0–15 pts)
     - **Active Billing Disputes** (0–10 pts)
     - **Collection Inactivity / Recency** (0–10 pts)
   - Categorizes risk into 4 clear bands: `low` (0–25), `medium` (26–50), `high` (51–75), `critical` (76–100).

2. **Cash Recovery Forecasting & Invariant Protection**:
   - Computes statistical cash realization projections across `daily`, `weekly`, and `monthly` horizons.
   - Provides 3 calibrated confidence tiers: **Conservative (95% CI)**, **Expected (Weighted)**, and **Optimistic**.
   - **Accounting Invariant**: A promise-to-pay is never booked as cash received. Pending promises are tracked independently as a separate dimension.
   - **Strict Currency Isolation**: Separate calculation pipelines prevent summing across currencies (e.g. INR vs USD).

3. **What-If Scenario Simulator**:
   - In-memory simulation allowing finance operators to test changes in collection acceleration (+10%), customer payment delays (+15 days), or promise fulfillment rates.
   - Computes projected recovery and net delta without mutating any database records.

4. **Cash Recovery Copilot**:
   - Conversational AI grounded strictly in tenant-authorized database facts.
   - Answers natural language questions regarding top overdue receivables, weekly recovery expectations, and payment commitments.
   - **Prompt Injection Defense**: Rejects attempts to alter database state, delete invoices, or bypass access controls.
   - Indian localization: Demonstrates workflows with fictional Karnataka businesses (e.g. Demo Cauvery Components, Demo Sahyadri Engineering, Demo Namma Industrial Supplies) and contacts (Kavya Hegde, Raghavendra Gowda, Nandini Shetty).

5. **Actionable Recommendations**:
   - Rules-driven recommendations (e.g. `send_demand_letter`, `offer_payment_plan`, `follow_up_promise`) with auditable lifecycle statuses (`pending`, `accepted`, `dismissed`, `deferred`).

---

## Database Schema (9 Tables)

| Table | Description |
|---|---|
| `customer_intelligence_profiles` | Behavioral tracking (avg delay days, on-time payment rate, promise fulfillment rate, balance) |
| `invoice_risk_assessments` | Explainable 0–100 risk score, risk band, and 6-factor JSON breakdown |
| `recovery_forecasts` | Statistical cash realization projections (conservative, expected, optimistic, promised) |
| `intelligence_recommendations` | Concrete operational advice with transparent rationale and suggested action |
| `copilot_conversations` | Conversational session logs between finance users and Copilot |
| `copilot_messages` | Grounded chat history with structured payload details |
| `intelligence_feedback` | User ratings and feedback on Copilot responses and recommendations |
| `outbox_events` | Transactional outbox staging CloudEvents v1.0 domain events |
| `processed_events` | Idempotent consumer deduplication store |

---

## REST API Reference

All authenticated endpoints require a valid JWT `Authorization: Bearer <token>` and `X-Organization-Id: <uuid>`.

### Risk Assessments
- `POST /api/v1/intelligence/risk` — Assess invoice delinquency risk (`intelligence.read`)
- `GET /api/v1/intelligence/risk` — List invoice risk assessments (`intelligence.read`)
- `GET /api/v1/intelligence/risk/:id` — Get risk assessment with 6-factor breakdown (`intelligence.read`)

### Cash Recovery Forecasts & Simulation
- `GET /api/v1/intelligence/forecasts` — Get latest recovery forecast (`intelligence.read`)
- `POST /api/v1/intelligence/forecasts` — Generate new forecast snapshot (`intelligence.forecasts.manage`)
- `POST /api/v1/intelligence/forecasts/simulate` — Run in-memory scenario simulation (`intelligence.forecasts.manage`)

### Cash Recovery Copilot
- `POST /api/v1/intelligence/copilot/inquire` — Ask Copilot grounded financial question (`intelligence.copilot`)
- `GET /api/v1/intelligence/copilot/conversations/:id/messages` — Fetch conversation messages (`intelligence.copilot`)

### Recommendations & Dashboard
- `GET /api/v1/intelligence/recommendations` — List pending recommendations (`intelligence.read`)
- `POST /api/v1/intelligence/recommendations/:id/action` — Act on recommendation (`intelligence.recommendations.manage`)
- `GET /api/v1/intelligence/dashboard` — Aggregated portfolio risk KPIs and top delinquencies (`intelligence.read`)
- `GET /health` & `GET /ready` — Liveness and readiness health probes

---

## Running & Testing

```bash
# Run unit, security, and integration test suite
npm --prefix "apps/api/services/intelligence" test

# Run database migrations
npm run migrate:intelligence
```
