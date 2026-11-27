# Module 17 — Credit Notes Service

## 1. Purpose
The Credit Notes Service (`apps/api/services/credit-notes/`, Port `4014`) manages financial credit adjustments against eligible issued invoices. It supports partial and full credit notes, Indian GST component splits (`CGST`, `SGST`, `IGST`), dual-control approval workflows, concurrency-safe sequential numbering, immutable PDF 1.4 snapshots, and event-driven balance coordination with the Invoices Service.

## 2. Lifecycle & State Machine
- `DRAFT` → `PENDING_APPROVAL` (if `total_amount > auto_approve_threshold`) or `APPROVED`
- `PENDING_APPROVAL` → `APPROVED` (dual-control enforced: creator cannot approve own request) or `DRAFT` (rejected with reason)
- `APPROVED` (or `DRAFT` within threshold) → `ISSUED` (allocates sequential `CN-FYXXXX-XXXXXX`)
- `ISSUED` → `PARTIALLY_APPLIED` → `FULLY_APPLIED`
- `DRAFT` / `PENDING_APPROVAL` / `APPROVED` / unapplied `ISSUED` → `VOIDED` (issued numbers are never reused; applied credit notes cannot be voided)

## 3. Financial Calculation & Integrity Rules
- Pure BigInt fixed-point decimal arithmetic via `@vyapaar/shared` (`addDecimal`, `subDecimal`, `mulDecimal`, `divDecimal`, `compareDecimal`, `roundHalfUp`).
- Supports currency-specific precision (`INR`=2, `JPY`=0, `KWD`=3) and both `is_tax_inclusive` and tax-exclusive pricing matching the source invoice.
- Prevents over-crediting at **both** line-quantity level and invoice-total level across all non-voided credit notes for the source invoice.
- **Payment/Refund Boundary**: A credit note reduces an invoice obligation (`credited_amount`); it never silently issues cash refunds or reverses payments. If `applyAmount > invoice.balance_due`, application is blocked and operators are directed to the Payments Service refund workflow (`POST /api/v1/payments/:id/refund`).

## 4. API Endpoints (`/api/v1/credit-notes`)
- `GET /stats` — Dashboard KPI metrics
- `GET /export` — Structured JSON export for authorized consumers
- `GET /approval-config`, `PUT /approval-config` — Organization approval threshold & dual-control policy
- `GET /numbering-config`, `PUT /numbering-config` — Organization numbering prefix
- `GET /invoice/:invoiceId` — Credit eligibility & credit notes for an invoice
- `GET /number/:creditNoteNumber` — Lookup by issued number
- `POST /`, `GET /`, `GET /:id`, `PATCH /:id` — Draft creation, listing, detail, draft editing
- `POST /:id/submit`, `POST /:id/approve`, `POST /:id/reject` — Approval workflow
- `POST /:id/issue`, `POST /:id/apply`, `POST /:id/void` — Issuance, invoice application, voiding
- `GET /:id/pdf` — Pure Node.js PDF 1.4 snapshot rendering

## 5. Known Limitations
- Multi-invoice single credit note is not supported; each credit note maps to one authoritative source invoice for strict GST auditability.
