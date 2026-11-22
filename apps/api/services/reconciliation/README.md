# Vyapaar NextGEN — Reconciliation Microservice

## Overview
The **Reconciliation Microservice** (`@vyapaar/reconciliation`) manages tenant bank account master configurations, bank statement ingestion (CSV parsing, column mapping, balance validation), transaction normalization and fingerprint deduplication, automated and manual payment matching with an explainable 5-tier rules hierarchy, reconciliation session lifecycle management with separation of duties, and exception tracking within the Vyapaar NextGEN platform.

Running on port `4008`, the service is protected by tenant context validation (`X-Organization-Id`), token authentication (`Bearer <jwt>`), and granular RBAC permissions.

## Key Capabilities
- **Tenant Bank Account Management**: Configures bank accounts with masked identifiers (`••••1234`), balances, currency, and cryptographic hashes without exposing raw credentials.
- **Bank Statement Ingestion**: Multi-format CSV parser with delimiter auto-detection, RFC-4180 parsing, multi-format date extraction, Indian and US number formatting, opening/closing balance validation, and SHA-256 duplicate file detection.
- **Transaction Normalization & Fingerprinting**: Extracts credits and debits into canonical records, computing SHA-256 transaction fingerprints (`transaction_hash`) for deterministic row deduplication.
- **Explainable Matching Engine**:
  - **Rule 1 (Exact Reference Match)**: Reference + amount + currency agreement (100% confidence score).
  - **Rule 2 (External/Bank Reference Match)**: External UTR / bank reference + amount + currency agreement (90-95% confidence score).
  - **Rule 3 (Amount + Date Window)**: Exact amount + transaction date within configurable ±N days window (80-85% confidence score).
  - **Rule 4 (Payer Consistency + Amount)**: Payer counterparty name detected in narration + exact amount (75-80% confidence score).
  - **Rule 5 (Candidate Suggestion)**: Lower scoring candidates surfaced for manual human review (<80%).
  - **Strict Mandatory Invariants**: Rejects cross-currency matching, conflicting references, or cross-tenant links.
- **Manual Matching Workflow**: Interactive split-view linking bank statement transactions with recorded payments from Payments Service (Port 4007).
- **Controlled Match Reversals**: Allows reversing matches with mandatory audit reasons, automatically restoring bank transactions to `unmatched` without deleting historical evidence.
- **Reconciliation Exception Registry**: Discrepancy management for unmatched credits, unmatched debits, unmatched payments, amount discrepancies, and reversal discrepancies with assignees and audit resolution notes.
- **Session Lifecycle & Separation of Duties**: Auditable session lifecycle (`draft` → `in_progress` → `completed` → `approved`). Strict separation of duties prevents session creators or completers from approving their own sessions.
- **Inbound Event Consumer**: Listens on RabbitMQ topic exchange `vyapaar.events.topic` to handle `payment.reversed.v1` and `payment.allocation_reversed.v1` (reversing linked matches and logging discrepancies), as well as `organization.suspended.v1` and `organization.reactivated.v1`.
- **Transactional Outbox**: Emits CloudEvents v1.0 compliant domain events (`reconciliation.statement_uploaded.v1`, `reconciliation.statement_processed.v1`, `reconciliation.transaction_imported.v1`, `reconciliation.match_suggested.v1`, `reconciliation.match_confirmed.v1`, `reconciliation.match_reversed.v1`, `reconciliation.exception_created.v1`, `reconciliation.exception_resolved.v1`, `reconciliation.session_completed.v1`, `reconciliation.session_approved.v1`).

## Endpoints Summary
- `POST /api/v1/reconciliation/bank-accounts` - Create bank account
- `GET /api/v1/reconciliation/bank-accounts` - List bank accounts
- `GET /api/v1/reconciliation/bank-accounts/:id` - Bank account detail
- `PUT /api/v1/reconciliation/bank-accounts/:id` - Update bank account
- `PATCH /api/v1/reconciliation/bank-accounts/:id/status` - Update account status
- `POST /api/v1/reconciliation/statements/inspect` - Inspect CSV statement headers and preview rows
- `POST /api/v1/reconciliation/statements/process` - Upload and process statement with column mapping
- `GET /api/v1/reconciliation/statements` - List statements
- `GET /api/v1/reconciliation/statements/:id` - Statement detail with transactions
- `GET /api/v1/reconciliation/matching/candidates` - Query matching candidates for transaction
- `POST /api/v1/reconciliation/matching/manual` - Create manual match
- `POST /api/v1/reconciliation/matching/auto` - Execute automatic batch matching
- `GET /api/v1/reconciliation/matching/matches` - List matches
- `POST /api/v1/reconciliation/matching/:id/approve` - Approve match
- `POST /api/v1/reconciliation/matching/:id/reverse` - Reverse match with audit reason
- `POST /api/v1/reconciliation/sessions` - Create reconciliation session
- `GET /api/v1/reconciliation/sessions` - List sessions
- `GET /api/v1/reconciliation/sessions/:id` - Session detail
- `POST /api/v1/reconciliation/sessions/:id/complete` - Mark session completed
- `POST /api/v1/reconciliation/sessions/:id/approve` - Approve session (separation of duties enforced)
- `POST /api/v1/reconciliation/exceptions` - Log discrepancy exception
- `GET /api/v1/reconciliation/exceptions` - List exceptions
- `GET /api/v1/reconciliation/exceptions/:id` - Exception detail
- `PUT /api/v1/reconciliation/exceptions/:id/assign` - Assign exception
- `POST /api/v1/reconciliation/exceptions/:id/resolve` - Resolve exception with audit notes
- `GET /api/v1/reconciliation/reports/summary` - Reconciliation dashboard summary KPIs
- `GET /api/v1/reconciliation/reports/unmatched-transactions` - Unmatched transaction report
- `GET /api/v1/reconciliation/reports/discrepancies` - Discrepancy report
- `GET /health` - Health check probe
- `GET /docs/openapi.json` - OpenAPI 3.0 specification
