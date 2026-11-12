# Vyapaar NextGEN — Customers Microservice

The **Customers Microservice** (`@vyapaar/customers`) is the authoritative **Customer Master Data Management (MDM)** service for Vyapaar NextGEN on **Port 4004**. It manages organization-scoped B2B and individual customer records, multi-contact directories, international billing/shipping addresses, custom tags, credit policy configuration, duplicate detection, immutable customer notes, and chronological audit timelines.

> **Bounded Context Principle**: Customers Service owns customer master records and configured credit limits/terms. It intentionally **never stores or fabricates actual financial balances, invoices, or payments**—those belong to future financial services.

---

## Core Capabilities

- **Customer Master Lifecycle**: Create, list, filter, search, sort, inspect, update, soft-archive, and restore customers cleanly.
- **Concurrency-Safe Auto-Generated Customer Codes**: Generates sequential codes (`CUS-000001`, `CUS-000002`, ...) using `customer_code_sequences` with row locking and per-organization serialization. Manual code override is guarded by elevated permissions (`customers.update` / `roles.manage`).
- **India & International Support**: Optional Indian `GSTIN` (15-char) and `PAN` (10-char) validation; international B2B and individual accounts supported without mandatory tax IDs.
- **Contacts Directory**: Multiple contacts per customer with transactional single active primary contact invariant (`is_primary`).
- **Multi-Address Registry**: Billing, shipping, office, and other international address formats with single default address per type (`is_default`).
- **Tags & Categories**: Tenant-scoped unique tags (`customer_tags`), relational assignments (`customer_tag_assignments`), and customer filtering by tag.
- **Configured Credit Terms**: Precise `NUMERIC(18,2)` credit limit, `payment_terms_days`, currency, `credit_status` (`good`, `on_hold`, `blocked`), and internal `credit_notes`.
- **Duplicate Detection Engine**: Explains high-confidence (`GSTIN`, `PAN`), medium-confidence (`email`, normalized `phone`), and low-confidence (`customerName`) matches within the tenant without blocking legitimate related companies.
- **Notes & Activity Timeline**: Append-only `customer_notes` and chronological `customer_activity` timeline with actor & correlation IDs.
- **Bulk Ingestion Readiness**: `/api/v1/customers/bulk` endpoint (max 100 rows) with per-row error reporting and `Idempotency-Key` support for future Imports Service.
- **Security & Multi-Tenancy**: Strict JWT validation, tenant UUID isolation, RabbitMQ-backed suspension enforcement (`tenantStatusService`), and deny-by-default RBAC via Module 4 Access Control integration.
- **Transactional Outbox & RabbitMQ**: Publishes versioned `customer.*.v1` CloudEvents v1.0 events atomically via `outbox_events` to `vyapaar.events.topic`.

---

## Database Schema

1. `customers`
2. `customer_contacts`
3. `customer_addresses`
4. `customer_tags`
5. `customer_tag_assignments`
6. `customer_notes`
7. `customer_activity`
8. `customer_code_sequences`
9. `outbox_events`

---

## API Endpoints & Permissions (`/api/v1/customers`)

| Method & Path | Permission Required | Description |
| :--- | :--- | :--- |
| `GET /health` | Public | Liveness probe |
| `GET /api/v1/customers/docs` | Public | Swagger UI Explorer |
| `GET /api/v1/customers/stats/dashboard` | `customers.read` | Real-time aggregated customer stats |
| `POST /api/v1/customers/duplicates/check` | `customers.read` | Duplicate customer match inspection |
| `POST /api/v1/customers/bulk` | `customers.create` | Idempotent batch customer creation |
| `GET /api/v1/customers` | `customers.read` | Search, filter, sort, and paginate |
| `POST /api/v1/customers` | `customers.create` | Create customer with optional embedded contact/addresses |
| `GET /api/v1/customers/:id` | `customers.read` | Full customer profile + relations |
| `PATCH / PUT /api/v1/customers/:id` | `customers.update` | Update customer details (preserves code) |
| `DELETE / POST /api/v1/customers/:id(/archive)` | `customers.archive` | Soft-archive customer |
| `POST /api/v1/customers/:id/restore` | `customers.update` | Restore archived customer |
| `GET /api/v1/customers/:id/credit-terms` | `customers.read` | View credit policy |
| `PATCH / PUT /api/v1/customers/:id/credit-terms` | `customers.update` | Update credit policy & status |
| `GET / POST /api/v1/customers/:id/notes` | `customers.read` / `customers.update` | List or append immutable notes |
| `GET /api/v1/customers/:id/activity` | `customers.read` | Paginated chronological audit timeline |
| `GET / POST / PATCH / DELETE .../contacts` | `customers.read` / `customers.update` | Contacts & primary designation |
| `GET / POST / PATCH / DELETE .../addresses` | `customers.read` / `customers.update` | Addresses & default designation |
| `GET / POST / PATCH / DELETE .../tags` | `customers.read` / `create` / `update` / `archive` | Master tags & customer assignments |

---

## Development & Test Commands

```bash
# Run unit, security, concurrency & integration tests (Vitest + Supertest)
npm run test --workspace=@vyapaar/customers

# Run PostgreSQL migrations
npm run migrate:customers

# Start microservice on port 4004
npm run dev:customers
```
