# Vyapaar NextGEN — Invoices Microservice (`@vyapaar/invoices`)

Multi-tenant B2B Invoices & Billing Microservice (**Module 7**) on port `4006`.

## Responsibilities

- Draft invoice creation and editing (editing restricted strictly to `draft` status).
- Exact fixed-point `BigInt` decimal computation for quantities, rates, line/header discounts, CGST/SGST/IGST/zero-rated tax, and round-offs.
- Atomic, concurrency-safe sequential invoice numbering (`INV-000001`) assigned upon issuance.
- Immutable snapshotting of customer billing profiles, product SKUs/HSN/SAC codes, and GST component breakdowns upon issuance.
- Controlled void workflow (blocks voiding invoices with existing payments/credits) and revision draft cloning (`POST /:id/revise`).
- Dependency-free PDF 1.4 invoice rendering (`GET /:id/pdf`).
- Idempotent consumption of financial settlement events (`payment.allocated.v1`, `payment.reversed.v1`, `credit_note.applied.v1`) via `processed_events`.

## Database Ownership

Tables owned exclusively by `@vyapaar/invoices`:
`invoices`, `invoice_lines`, `invoice_number_sequences`, `invoice_status_history`, `invoice_tax_snapshots`, `invoice_activity`, `outbox_events`, `processed_events`.

## Commands

```bash
npm run dev:invoices
npm run migrate:invoices
npm test --workspace=@vyapaar/invoices
```
