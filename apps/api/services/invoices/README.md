# Vyapaar NextGEN — Invoices Microservice (`@vyapaar/invoices`)

Multi-tenant B2B Invoices & Billing Microservice (**Module 7**) running independently on port `4006`.

## Responsibilities & Capabilities

- **Invoice Draft Workflow**: Create (`POST /`), update (`PUT`/`PATCH /:id`), preview (`GET /:id/preview`), and safely delete unissued drafts (`DELETE /:id`). Editing or deleting issued financial documents is strictly rejected (`409 Conflict`).
- **Exact Financial Arithmetic & Multi-Currency Precision**: Uses pure `BigInt` fixed-point decimal math (`@vyapaar/shared/money`) with ISO-4217 currency precision (`JPY`/`KRW` = 0 decimals, `KWD`/`BHD`/`OMR` = 3 decimals, `INR`/`USD`/`EUR`/`GBP` = 2 decimals) and `HALF_UP` rounding. Line discounts apply before proportional header discounts; GST (`CGST`/`SGST`/`IGST`/`ZERO_RATED`) computes per adjusted taxable line amount.
- **Configurable Concurrency-Safe Invoice Numbering**: Supports organization-scoped `prefix`, `numbering_format` (`{PREFIX}`, `{FY}`, `{YYYY}`, `{SEQ}`), `padding_length`, `financial_year`, and `reset_policy` (`never`, `financial_year`, `calendar_year`) allocated atomically upon issuance.
- **Immutable Customer, Product & Tax Snapshots**: Resolves verified customer billing profiles and active catalog products via Customers (`4004`) and Products (`4005`) HTTP APIs and freezes snapshots onto issued invoices. Rejects cross-tenant, archived, or blocked customer/product references.
- **Controlled Lifecycle & Pending Payment Boundary**: Owns `draft`, `issued`, `voided`, and revision drafts (`POST /:id/revise`). Payment-derived states (`partially_paid`, `paid`) sync exclusively via idempotent inbound RabbitMQ events (`payment.allocated.v1`, `payment.reversed.v1`, `credit_note.applied.v1`) guarded by `processed_events`. Overdue evaluation (`is_overdue`) requires `balance_due > 0` past `due_date`.
- **PDF Rendering & OpenAPI**: Renders `%PDF-1.4` invoices from stored snapshots (`GET /:id/pdf`) and exposes OpenAPI 3.0.3 spec (`GET /docs/openapi.json`).

> **Jurisdiction & Compliance Notice**: GST (`CGST`/`SGST`/`IGST`) and zero-rated buckets provide extensible tax modeling for B2B billing workflows. Statutory GST portal e-Invoicing (IRN/QR) and jurisdiction-specific legal filings require dedicated future integration (e.g. Module 9 Tax Engine).

## Database Ownership

Exclusive tables managed via Sequelize migrations (`20261112000002`, `20261112000003`):
- `invoices`, `invoice_lines`, `invoice_number_sequences`, `invoice_status_history`, `invoice_tax_snapshots`, `invoice_activity`, `outbox_events`, `processed_events`.

## RBAC Permissions

Enforced deny-by-default via Module 4 Access Control (`invoices.*`):
`invoices.read`, `invoices.create`, `invoices.update` / `invoices.update_draft`, `invoices.issue`, `invoices.void`, `invoices.delete_draft`, `invoices.export`, `invoices.manage_numbering`.

## Commands & Verification

```bash
# Run locally
npm run dev:invoices

# Apply database migrations
npm run migrate:invoices

# Run automated unit, security & integration tests
npm test --workspace=@vyapaar/invoices

# Docker Compose (with services profile)
docker compose --profile services up -d --build invoices-service
```
