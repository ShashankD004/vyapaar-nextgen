# Vyapaar NextGEN — Payments Microservice

## Overview
The **Payments Microservice** (`@vyapaar/payments`) handles manual external payment recording, multi-invoice allocation, controlled reversals, refund tracking, receipt generation, and financial event propagation within the Vyapaar NextGEN platform.

Running on port `4007`, the service is protected by tenant context validation, token authentication, and granular RBAC permissions.

## Key Capabilities
- **Payment Recording**: Records incoming payments across supported methods (`bank_transfer`, `upi`, `cheque`, `cash`, `card`, `other`).
- **Atomic Reference Generation**: Generates sequential gap-free references (`PAY-XXXXXX`) per organization.
- **Idempotency Protection**: Supports `Idempotency-Key` headers to prevent duplicate financial records.
- **Multi-Invoice Allocation**: Allocates single payments across multiple customer invoices, tracks partial payments and unallocated balances.
- **Exact Decimal Arithmetic**: Uses pure integer BigInt fixed-point arithmetic via `@vyapaar/shared/money` with ISO-4217 minor currency precision.
- **Controlled Reversals**: Allows reversing allocations or entire payments without destroying audit history; restores invoice balances and payment allocatable balances.
- **Controlled Refunds**: Tracks customer refunds bounded strictly by available unallocated funds.
- **Electronic Receipts**: Generates structured printable receipts with settlement breakdowns.
- **Transactional Outbox**: Emits CloudEvents v1.0 standard events to RabbitMQ (`payment.created.v1`, `payment.allocated.v1`, `payment.allocation_reversed.v1`, `payment.reversed.v1`, `payment.refund_recorded.v1`).

## Endpoints Summary
- `POST /api/v1/payments` - Record new payment
- `GET /api/v1/payments` - List payments (search, filters, pagination)
- `GET /api/v1/payments/summary` - Dashboard KPI summary
- `GET /api/v1/payments/unallocated` - Query unallocated payments
- `GET /api/v1/payments/:id` - Payment detail with allocations and audit activities
- `POST /api/v1/payments/:id/allocations` - Allocate payment to invoices
- `POST /api/v1/payments/allocations/:id/reverse` - Reverse individual allocation
- `POST /api/v1/payments/:id/reverse` - Reverse payment
- `POST /api/v1/payments/:id/refund` - Record refund
- `GET /api/v1/payments/:id/receipt` - Generate printable payment receipt
- `GET /api/v1/payments/customers/:customerId` - Customer payment history
- `GET /api/v1/payments/invoices/:invoiceId` - Invoice payment history
- `GET /api/v1/payments/docs/openapi.json` - OpenAPI 3.0 specification
- `GET /health` & `GET /ready` - Health and readiness probes
