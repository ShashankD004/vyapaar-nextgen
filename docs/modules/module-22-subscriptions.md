# Module 22 — Subscriptions Microservice (`@vyapaar/subscriptions`)

## 1. Overview & Purpose

The **Subscriptions Microservice** (`apps/api/services/subscriptions/`, Port `4022`) governs Vyapaar NextGEN's SaaS commercial plans, organization subscriptions, exact BigInt GST billing calculations, feature entitlements, and idempotent usage tracking.

---

## 2. Database Schema & Migrations

Migration: `apps/api/services/subscriptions/migrations/20261122000001-create-subscriptions-tables.cjs`

- `subscription_plans`: Configurable plan definitions (`starter`, `growth`, `professional`, `enterprise`) with `base_price`, `tax_rate_percent`, `trial_days`, `version`, and `features`
- `subscriptions`: Organization-scoped lifecycle (`PENDING_ACTIVATION`, `TRIALING`, `ACTIVE`, `PAST_DUE`, `PAUSED`, `CANCELLED`, `EXPIRED`)
- `subscription_entitlements`: Per-organization feature flags & numeric/unlimited (`-1`) limits + authorized admin overrides
- `subscription_usage_records`: Idempotent period usage counters
- `subscription_billing_records`: SaaS billing & GST tax records (strictly separate from customer receivables `invoices` & `payments`)
- `subscription_history`, `outbox_events`, `processed_events`

---

## 3. Lifecycle & Payment Integration Boundary

- Paid subscriptions start in `PENDING_ACTIVATION` and only activate (`ACTIVE`) when an authoritative `subscription_payment.confirmed.v1` event or `/confirm-payment` webhook is received.
- Duplicate payment confirmation events (`paymentEventId`) are deduplicated in `processed_events` and never extend a billing period twice.
- Upgrades compute exact BigInt prorated differences; downgrades are scheduled for end-of-cycle (`scheduled_downgrade_plan_code`) without ever deleting existing business records.
