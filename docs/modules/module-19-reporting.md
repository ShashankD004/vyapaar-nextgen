# Module 19 — Reporting Microservice (`@vyapaar/reporting`)

## 1. Overview & Purpose

The **Reporting Microservice** (`apps/api/services/reporting/`, Port `4017`) provides structured financial, operational, collections, reconciliation, customer, and product reporting across the Vyapaar NextGEN platform.

It operates strictly on a **microservice-owned PostgreSQL schema** and retrieves authoritative domain records from owning services via authenticated internal HTTP adapters (`source-adapter.service.js`), preserving zero cross-service database queries.

---

## 2. Database Schema & Migrations

Migration: `apps/api/services/reporting/migrations/20261119000001-create-reporting-tables.cjs`

| Table | Purpose |
| :--- | :--- |
| `report_definitions` | Versioned report catalogue metadata (system & custom definitions) |
| `report_executions` | Synchronous & asynchronous report runs, parameters, currency totals, and stored outputs |
| `report_schedules` | Recurring tenant-isolated report schedules (default timezone `Asia/Kolkata`) |
| `outbox_events` | Transactional CloudEvents v1.0 outbox |
| `processed_events` | Idempotent inbound event deduplication |

---

## 3. System Report Catalogue (14 Reports)

- **Financial**: `ar_summary`, `ar_ageing`, `outstanding_invoices`, `invoice_register`, `payments_received`, `unallocated_payments`, `credit_notes_register`
- **Collections**: `collections_performance`, `broken_promises`
- **Reconciliation**: `reconciliation_summary`
- **Customers**: `customer_outstanding`
- **Products**: `product_catalogue_tax`
- **Operational**: `workflow_execution_summary`, `audit_activity_summary`

### Accuracy & Integrity Guarantees
- **BigInt Fixed-Point Arithmetic**: All monetary aggregations use `@vyapaar/shared/money` exact BigInt arithmetic.
- **Strict Currency Isolation**: Never sums mixed currencies; outputs `currencyTotals` grouped by ISO currency code (`INR`, `USD`, etc.).
- **6-Bucket AR Ageing**: `not_yet_due`, `1_30`, `31_60`, `61_90`, `91_120`, `over_120` computed in tenant timezone (`Asia/Kolkata` default).
- **CWE-1236 Formula Injection Protection**: CSV/XLSX cells beginning with `=`, `+`, `-`, `@`, `\t`, `\r` are neutralized on export.

---

## 4. API Endpoints (`/api/v1/reports` & `/api/v1/reporting`)

- `GET /api/v1/reports` — List report definitions (`?category=&q=`)
- `GET /api/v1/reports/categories` — List report categories
- `GET /api/v1/reports/:reportCode` — Get report definition & column metadata
- `POST /api/v1/reports/:reportCode/run` — Execute report (`sync` or `async`, `json` / `csv` / `xlsx` / `pdf`)
- `GET /api/v1/reports/executions` — List tenant execution history
- `GET /api/v1/reports/executions/:id` — Get execution details & payload
- `POST /api/v1/reports/executions/:id/cancel` — Cancel pending/running execution
- `GET /api/v1/reports/executions/:id/download` — Download generated file (`csv`, `xlsx`, `pdf`, `json`)
- `GET /api/v1/reports/schedules` — List schedules
- `POST /api/v1/reports/schedules` — Create schedule
- `PATCH /api/v1/reports/schedules/:id` — Update/toggle schedule
- `DELETE /api/v1/reports/schedules/:id` — Delete schedule
- `GET /api/v1/reports/docs/openapi.json` — OpenAPI 3.0 specification
