# Service Responsibilities & Domain Boundaries

This document defines the exact boundary, ownership, key operations, and phase assignment for each service in the Vyapaar NextGEN platform.

---

## 1. Module Scope Matrix

| Service Name | Package / Location | Phase | Status | Primary Responsibilities |
| :--- | :--- | :--- | :--- | :--- |
| **API Gateway** | `apps/api/gateway` | Module 1 | **Implemented** | Central routing, CORS, Helmet, correlation tracking, rate limiting, OpenAPI docs, service proxies |
| **Auth Service** | `apps/api/services/auth` | Module 2 | **Implemented** | Identity management, registration, login, refresh rotation, reuse detection, session revocation, password reset |
| **Organizations Service** | `apps/api/services/organizations` | Module 3 | **Implemented** | Multi-tenant organization boundaries, memberships, tenant RBAC, owner safeguards, invitations, settings |
| **Access Control Service** | `apps/api/services/access-control` | Module 4 | **Implemented** | Granular permissions catalogue (68 entries), system & custom roles, owner invariant safeguards, permission caching, authorization engine |
| **Customers Service** | `apps/api/services/customers` | Module 5 | **Implemented** | Customer master records, auto customer codes, contacts, addresses, tags, credit policy, duplicate detection, notes, activity timeline |
| **Products Service** | `apps/api/services/products` | Module 6 | **Implemented** | Product & service catalog, concurrency-safe `PRD-XXXXXX` SKUs, nested categories, UOMs, GST tax slabs, HSN/SAC codes, price history, activity timeline |
| **Invoicing Service** | `apps/api/services/invoices` | Module 7 | **Implemented** | B2B GST invoice drafts, issuance, sequential `INV-XXXXXX` numbers, immutable customer/product & tax snapshots, voiding, revisions, PDF rendering |
| **Payment Service** | `apps/api/services/payments` | Module 8 | **Implemented** | Manual payment recording across methods, sequential `PAY-XXXXXX` numbers, multi-invoice allocation, controlled reversals, bounded refunds, receipt generation |
| **Reconciliation Service** | `apps/api/services/reconciliation` | Module 9 | **Implemented** | Bank account config, CSV parsing & mapping, transaction deduplication, 5-tier explainable matching, session lifecycle, separation of duties, exceptions |
| **Collections Service** | `apps/api/services/collections` | Module 10 | **Implemented** | Prioritization engine (0-100 scoring), 6-bucket aging analysis, promise-to-pay lifecycle, billing dispute resolution, automated dunning rules, outbox |
| **Web Frontend** | `apps/web` | Module 0–10 | **Implemented** | Single-page UI, layout shells, useAuthorization hook, Can component, Customers, Products, Invoices, Payments, Reconciliation & Collections Portals |
| **Shared Package** | `packages/shared` | Module 0 | **Implemented** | Standard errors, structured logger, CloudEvents envelopes, Zod primitives |
| **Vendor Service** | `apps/api/services/vendor` | Future | Planned | Supplier records, procurement agreements, bank details, vendor ledger links |
| **Inventory Service** | `apps/api/services/inventory` | Future | Planned | Multi-warehouse stock tracking, reservations, batch/serial tracking, transfers |
| **Order Service** | `apps/api/services/order` | Module 6 | Planned | Sales & purchase order lifecycles, approval workflows, fulfillment status |
| **Invoicing Service** | `apps/api/services/invoice` | Module 6 | Planned | Tax invoice generation, e-Invoicing (IRN), e-Way bills, credit notes |
| **Payment Service** | `apps/api/services/payment` | Module 7 | Planned | Gateway integration (Razorpay/Cashfree), webhook processing, settlement |
| **Accounting Service** | `apps/api/services/accounting` | Module 7 | Planned | Automated journal entries, chart of accounts, P&L, balance sheet |
| **Tax Service** | `apps/api/services/tax` | Module 8 | Planned | Real-time GST calculation, reverse charge mechanism, GSTR-1/3B summaries |
| **Banking Service** | `apps/api/services/banking` | Module 8 | Planned | Open banking APIs, bank statement parsers, auto-reconciliation rules |
| **Payroll Service** | `apps/api/services/payroll` | Module 9 | Planned | Employee compensation, attendance sync, PF/ESI/TDS deductions |
| **Document Service** | `apps/api/services/document` | Module 9 | Planned | Headless PDF rendering, print templates, invoice watermarking, digital signing |
| **Notification Service** | `apps/api/services/notification` | Module 10 | Planned | WhatsApp Business API, SMS triggers, transactional email delivery |
| **Storage Service** | `apps/api/services/storage` | Module 10 | Planned | S3/MinIO file uploads, virus scanning, presigned access URLs |
| **Search Service** | `apps/api/services/search` | Module 11 | Planned | High-speed full text indexing, fuzzy search across catalog and invoices |
| **Analytics Service** | `apps/api/services/analytics` | Module 11 | Planned | Real-time revenue dashboards, cash flow velocity, dead-stock analytics |
| **Audit Service** | `apps/api/services/audit` | Module 11 | Planned | Append-only event logs, tamper detection, regulatory audit compliance |
| **Workflow Service** | `apps/api/services/workflow` | Module 12 | Planned | Business process automation, custom triggers, rule evaluation engine |
| **AI Assistant Service** | `apps/api/services/ai` | Module 12 | Planned | Invoice receipt OCR, conversational analytics, predictive inventory restocking |
| **Integration Service** | `apps/api/services/integration` | Module 12 | Planned | External ERP/e-commerce connectors (Shopify, Amazon, WooCommerce, Tally) |

---

## 2. Core Service Boundaries Detailed

### 2.1. API Gateway (`apps/api/gateway`) &mdash; Implemented in Module 1
- **Boundary**: Edge boundary facing public web traffic on port 4000.
- **Responsibilities**:
  - Enforce TLS/HTTPS termination and HTTP security headers via `helmet`.
  - Validate and normalize CORS requests from `apps/web`.
  - Inject distributed tracing identifiers (`x-correlation-id`).
  - Provide structured logging and standardized JSON error formatting.
  - Expose operational health checks at `/health` and readiness at `/ready`.
  - Reverse proxy to internal microservices via `createServiceProxy` with header sanitization (`x-organization-id` stripping) and configurable timeouts.
  - Surface active microservices directory at `/api/v1`.
- **Constraints**: Contains no business domain rules or database models.

### 2.2. Authentication Microservice (`apps/api/services/auth`) &mdash; Implemented in Module 2
- **Boundary**: Internal identity and session management microservice on port 4001.
- **Responsibilities**:
  - User registration with password complexity enforcement and unique lowercase email validation.
  - Email verification token issuance and single-use account activation.
  - Credential authentication with bcrypt (12 rounds) and anti-enumeration generic responses.
  - Signed JWT access token issuance (15-minute TTL) containing standard claims (`sub`, `email`, `iss`, `aud`, `iat`, `exp`, `jti`).
  - Opaque refresh token issuance (7-day TTL) stored securely as SHA-256 hashes in `auth_refresh_sessions`.
  - Refresh token rotation with token family tracking; immediate batch revocation of entire family upon reuse detection.
  - Session revocation: device-level logout (`POST /logout`) and global multi-device logout (`POST /logout-all`).
  - Password reset workflow with 15-minute CSPRNG tokens, timing-safe hash comparison, and active session revocation upon password update.
  - User profile endpoint (`GET /api/v1/auth/me`) protected by Bearer token authentication middleware with sensitive field redaction.
  - Swagger UI documentation at `/api/v1/auth/docs`.
- **Constraints**: Manages only authentication identities and credentials. Does not manage tenant memberships or RBAC permissions (delegated to Organization Service).

### 2.3. Organizations Microservice (`apps/api/services/organizations`) &mdash; Implemented in Module 3
- **Boundary**: Internal multi-tenant governance and membership microservice on port 4002.
- **Responsibilities**:
  - Multi-tenant organization lifecycle (create, update, suspend, reactivate).
  - Alphanumeric unique organization code enforcement (`^[a-z0-9-]+$`).
  - Strict tenant isolation: users can only view and manage organizations where they have active membership.
  - Membership lifecycle management with tenant-scoped roles (`owner`, `admin`, `member`).
  - **Critical Invariant Safeguard**: Prevents demoting, suspending, or removing the last remaining active owner of an organization (`403 Forbidden`).
  - Cryptographic invitation lifecycle: CSPRNG tokens, SHA-256 hash storage, expiration, duplicate checks, and strict email verification (authenticating user's email MUST match the invitation's invited email).
  - Tenant configuration settings: default currency, timezone, date format, fiscal year start, and notification preferences.
  - Transactional Outbox pattern: persists CloudEvents v1.0 specifications to `outbox_events` and publishes to RabbitMQ topic exchange `vyapaar.events.topic`.
  - Swagger UI documentation at `/api/v1/organizations/docs`.
- **Constraints**: Does not perform direct queries or joins against Auth Service database tables; relies strictly on standard JWT verification for caller identity.

### 2.4. Access Control Microservice (`apps/api/services/access-control`) &mdash; Implemented in Module 4
- **Boundary**: Internal authorization and RBAC governance microservice on port 4003.
- **Responsibilities**:
  - Authoritative catalogue of 32 granular permissions covering core operational domains.
  - Predefined system role templates (`business_owner`, `admin`, `finance_manager`, `accountant`, `collections_agent`, `viewer`).
  - Immutability safeguards preventing modification, deletion, or permission replacement of system roles.
  - Tenant-scoped custom role creation, update, and archival.
  - Member role assignments with duplicate active assignment prevention.
  - Critical invariant safeguard: Prevents revoking the last remaining active `business_owner` role in any organization (`403 Forbidden`).
  - Privilege escalation safeguard: Prevents non-owners/non-managers from assigning the `business_owner` role (`403 Forbidden`).
  - Dynamic Authorization Engine providing `getEffectivePermissions`, `hasPermission`, `hasAnyPermission`, `hasAllPermissions`, and contextual resource evaluation.
  - High-performance distributed caching (`perms:{organizationId}:{userId}`) with Redis and automatic in-memory map fallback.
  - Event-driven cache invalidation subscribing to organization lifecycle and membership events.
  - Transactional outbox pattern emitting CloudEvents v1.0 specifications to RabbitMQ topic exchange `vyapaar.events.topic`.
  - Swagger UI documentation at `/api/v1/access-control/docs`.
- **Constraints**: Validates Auth Service JWTs via shared secret and verifies organization context via middleware; performs zero cross-database queries or foreign keys against Auth or Organizations databases.

### 2.5. Shared Foundation (`packages/shared`) &mdash; Implemented in Module 0
- **Boundary**: Internal cross-cutting contracts and utility package.
- **Responsibilities**:
  - Export standard operational `AppError` hierarchies (`BadRequestError`, `NotFoundError`, `GatewayTimeoutError`, `ServiceUnavailableError`, etc.).
  - Export structured `Logger` utility with JSON output and metadata binding.
  - Export CloudEvents v1.0 `createEventEnvelope` and `validateEventEnvelope` utilities.
  - Export Zod validation primitives (UUID, Email, Phone, Indian GSTIN, Indian PAN, Pagination).
- **Constraints**: Absolutely no domain database entities, ORM models, or business logic.

### 2.6. Web Frontend (`apps/web`) &mdash; Implemented in Module 0 & Enhanced in Modules 1–8
- **Boundary**: User interface client layer.
- **Responsibilities**:
  - Modern React 18 single-page app bundled with Vite 6.
  - Tailwind CSS styling system.
  - Modular directory architecture (`components`, `layouts`, `routes`, `features`, `hooks`, `services`).
  - Live API Gateway health polling and presentation.
  - Client-side permission catalogue (`PERMISSIONS` constants).
  - Custom React hook `useAuthorization` for dynamic permission checking.
  - Declarative `<Can>` authorization guard component.
  - Feature portals: Auth, Organizations, Access Control, Customers, Products, Invoices, and Payments.
- **Constraints**: No direct database connections; all communication transits the API Gateway.

### 2.7. Payments Microservice (`apps/api/services/payments`) &mdash; Implemented in Module 8
- **Boundary**: Internal financial settlement and cash recovery microservice on port 4007.
- **Responsibilities**:
  - Manual payment recording across multiple payment methods (`bank_transfer`, `upi`, `cheque`, `cash`, `card`, `other`).
  - Sequential, concurrency-safe `PAY-XXXXXX` references generated per organization.
  - Strict idempotency protection via `Idempotency-Key` request header.
  - Multi-invoice payment allocation with exact integer minor unit decimal arithmetic (`@vyapaar/shared/money`).
  - Tracking of allocated, unallocated, refunded, and reversed amounts per payment.
  - Controlled allocation reversals restoring payment unallocated balance and invoice balance due.
  - Atomic full payment reversals marking payment reversed, reversing all active allocations, and restoring invoice balances.
  - Controlled customer refunds strictly bounded by available unallocated payment balance.
  - Structured printable/exportable payment receipts.
  - Chronological append-only payment activity audit trail.
  - Transactional Outbox pattern publishing CloudEvents v1.0 standard events to RabbitMQ topic exchange `vyapaar.events.topic`.
  - Swagger UI documentation at `/api/v1/payments/docs`.
- **Constraints**: Validates Auth Service JWTs via shared secret; verifies organization context via middleware; communicates with Customers Service (4004) and Invoices Service (4006) strictly via authenticated REST APIs or RabbitMQ domain events. Performs zero direct database access or foreign keys into upstream services. Never uses IEEE-754 floating-point arithmetic for financial amounts. Never deletes posted financial records.

### 2.8. Reconciliation Microservice (`apps/api/services/reconciliation`) &mdash; Implemented in Module 9
- **Boundary**: Internal bank reconciliation and statement matching microservice on port 4008.
- **Responsibilities**:
  - Bank account configuration with masked identifiers (`••••1234`) and cryptographic hashes.
  - Robust CSV parser with RFC-4180 parsing, multi-format date extraction, and balance validation.
  - Deterministic SHA-256 transaction hash deduplication (`transaction_hash`).
  - Explainable 5-tier matching engine (Rules 1-5) with 0-100 confidence scoring.
  - Interactive manual matching split-view and batch auto-matching.
  - Reconciliation session lifecycle with strict separation of duties.
  - Discrepancy exception registry with assignees and audit resolution notes.
  - Inbound AMQP payment reversal compensation consumer.
  - Transactional Outbox pattern emitting CloudEvents v1.0 standard events to `vyapaar.events.topic`.
- **Constraints**: No raw account numbers stored; zero cross-database queries into Payments or Invoices tables; strict currency matching invariants.

### 2.9. Collections Microservice (`apps/api/services/collections`) &mdash; Implemented in Module 10
- **Boundary**: Internal receivables intelligence, recovery, and dunning automation microservice on port 4009.
- **Responsibilities**:
  - Receivables aging analysis across 6 buckets (`not_yet_due`, `1_30`, `31_60`, `61_90`, `91_120`, `over_120`) with strict currency isolation.
  - Explainable prioritization engine with deterministic scoring (0–100) across 6 weighted factors.
  - Promise-to-pay lifecycle (`pending`, `fulfilled`, `partially_fulfilled`, `broken`, `cancelled`) evaluated against authoritative payment allocations.
  - Structured billing dispute workflow across 8 dispute reasons with non-destructive resolution outcomes (`upheld`, `denied`, `partially_upheld`, `withdrawn`).
  - Automated collection rules engine (overdue reminder tasks, broken promise escalations, auto-resolution) with idempotency keys.
  - Task and append-only activity tracking for debtor interactions.
  - Transactional Outbox pattern publishing CloudEvents v1.0 standard events to RabbitMQ topic exchange `vyapaar.events.topic`.
  - Inbound AMQP consumer handling `payment.allocated.v1`, `payment.created.v1`, `invoice.voided.v1`, and `organization.suspended.v1`.
- **Constraints**: A promise is never treated as received cash; never reduces invoice balances on promise creation; never alters invoices or reverses payments directly; communicates strictly via REST APIs and RabbitMQ events.
