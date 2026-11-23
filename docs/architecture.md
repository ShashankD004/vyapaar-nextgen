# Vyapaar NextGEN &mdash; System Architecture Document

## 1. Executive Summary

Vyapaar NextGEN is an enterprise-grade, distributed, event-driven commerce and ERP platform designed to handle end-to-end multi-tenant business operations including multi-tenant governance, catalog management, inventory control, automated GST invoicing, multi-channel payment reconciliation, and compliance.

The platform is designed around a decoupled, domain-driven microservices architecture consisting of **23 targeted services**, backed by a resilient messaging bus and scalable data layer.

> **Implementation Scope Notice (Module 9):**
> - **Module 0**: Monorepo foundation, shared contracts library (`@vyapaar/shared`), React frontend shell, and baseline containerized infrastructure (PostgreSQL, Redis, RabbitMQ) were established.
> - **Module 1**: The **API Gateway** was implemented with Helmet, CORS allowlists, Pino structured logging, sliding-window rate limiting, Swagger UI (`/api/v1/docs`), readiness checks (`/ready`), and service proxy routing.
> - **Module 2**: The **Authentication Microservice (`auth-service`)** was implemented inside `apps/api/services/auth/` on port `4001`. It handles identity, JWT and refresh token rotation with token family reuse detection, session management, and password recovery.
> - **Module 3**: The **Organizations Microservice (`organizations-service`)** was implemented inside `apps/api/services/organizations/` on port `4002`. It manages multi-tenant organizations, membership lifecycle, tenant-scoped roles (`owner`, `admin`, `member`), critical owner safeguards, cryptographic invitations, tenant settings, and transactional outbox event publishing.
> - **Module 4**: The **Access Control Microservice (`access-control-service`)** was implemented inside `apps/api/services/access-control/` on port `4003`. It provides enterprise RBAC, an authoritative catalogue of 68 granular permissions (expanded in Module 9), 6 seeded immutable system role templates, custom tenant roles, critical owner and privilege escalation safeguards, high-performance two-tier caching (Redis + Memory fallback), and dynamic authorization evaluation.
> - **Module 5**: The **Customers Microservice (`customers-service`)** is implemented inside `apps/api/services/customers/` on port `4004`. It provides multi-tenant Customer Master Data Management (MDM), concurrency-safe auto-generated `CUS-XXXXXX` customer codes, contacts, multi-address registry, custom tags, credit terms configuration, duplicate detection, notes and activity timelines, idempotent bulk ingestion, and RabbitMQ outbox event publishing.
> - **Module 6**: The **Products Microservice (`products-service`)** is implemented inside `apps/api/services/products/` on port `4005`. It provides multi-tenant Product & Service Catalogue Management with goods/services, concurrency-safe `PRD-XXXXXX` SKUs, nested categories & subcategories, 13 seeded system UOMs + custom UOMs, GST tax slabs + HSN/SAC codes, exact decimal selling price & optional cost with `products.cost.read` redaction, immutable price history & activity timelines, duplicate detection, idempotent `/bulk` ingestion, and CloudEvents outbox publishing.
> - **Module 7**: The **Invoices Microservice (`invoice-service`)** is implemented inside `apps/api/services/invoices/` on port `4006`. It provides multi-tenant B2B GST invoicing, draft/issue/void/revision lifecycles, exact `BigInt` fixed-point arithmetic via `@vyapaar/shared`, concurrency-safe `INV-XXXXXX` sequential numbers assigned strictly upon issuance, immutable customer/product & CGST/SGST/IGST snapshots, printable PDF 1.4 rendering, idempotent settlement event synchronization, Gateway proxying (`/api/v1/invoices/*`), and React Invoices UI (`/invoices`).
> - **Module 8**: The **Payments Microservice (`payments-service`)** is implemented inside `apps/api/services/payments/` on port `4007`. It provides multi-tenant manual payment recording, concurrency-safe sequential `PAY-XXXXXX` references, exact BigInt decimal arithmetic via `@vyapaar/shared/money`, multi-invoice allocation and partial settlement, controlled allocation reversals, full payment reversals, balance-bounded refunds, transactional CloudEvents outbox publishing, event-driven Invoices balance synchronization, Gateway proxying (`/api/v1/payments/*`), and React Payments UI (`/payments`).
> - **Module 9**: The **Reconciliation Microservice (`reconciliation-service`)** is implemented inside `apps/api/services/reconciliation/` on port `4008`. It provides tenant bank account master configurations, statement ingestion (CSV parsing, column mapping, opening/closing balance verification), deterministic transaction fingerprint deduplication (`transaction_hash`), automated and manual payment matching with an explainable 5-tier rules hierarchy (Rules 1-5), reconciliation session lifecycle management with separation of duties, discrepancy exception registry with assignees and audit resolution, inbound payment reversal compensation consumer, Transactional CloudEvents Outbox, Gateway proxying (`/api/v1/reconciliation/*`), and React Reconciliation UI (`/reconciliation`).
> - **Module 10**: The **Collections Microservice (`collections-service`)** is implemented inside `apps/api/services/collections/` on port `4009`. It provides receivables aging analysis across 6 buckets (`not_yet_due`, `1_30`, `31_60`, `61_90`, `91_120`, `over_120`), explainable prioritization scoring (0-100 score across 6 factors), promise-to-pay lifecycle evaluated against authoritative payment allocations, structured billing dispute workflow with non-destructive resolution outcomes, automated collection rules engine with idempotency keys, transactional CloudEvents outbox, inbound AMQP event consumer, Gateway proxying (`/api/v1/collections/*`), and React Collections UI (`/collections`).
> - **Module 11**: The **Communications Microservice (`communications-service`)** is implemented inside `apps/api/services/communications/` on port `4010`. It provides enterprise multi-channel dispatch (Email, SMS, WhatsApp), TRAI commercial messaging quiet-hours enforcement (21:00-08:00 IST Asia/Kolkata), native multilingual templating in Kannada (`kn`), English, and Hindi, customer opt-in/opt-out consent tracking, webhook callback signature verification, transactional CloudEvents outbox publishing, inbound AMQP event consumer, Gateway proxying (`/api/v1/communications/*`), and React Communications UI (`/communications`).
> - **Module 12 (Current)**: The **Intelligence Microservice (`intelligence-service`)** is implemented inside `apps/api/services/intelligence/` on port `4011`. It provides explainable 6-factor invoice risk scoring (0-100), debtor behavioral profiling, cash recovery forecasting with strict currency isolation and independent promise tracking, what-if scenario simulator, Cash Recovery Copilot conversational engine grounded in ledger records with mutation guards, transactional CloudEvents outbox, inbound AMQP consumer, Gateway proxying (`/api/v1/intelligence/*`), and React Intelligence UI (`/intelligence`).

---

## 2. High-Level Architecture Diagram

```text
                                  +-----------------------------+
                                  |      Client Layer           |
                                  |  (React 18 + Vite Web App)  |
                                  +--------------+--------------+
                                                 | HTTPS / REST
                                                 v
                                  +-----------------------------+
                                  |     API Gateway (Express)   |
                                  |  Port: 4000                 |
                                  |  - Helmet security headers  |
                                  |  - CORS allowlist filtering |
                                  |  - Sliding-window rate limit|
                                  |  - Pino structured logger   |
                                  |  - Correlation ID injection |
                                  |  - /health & /ready probes  |
                                  |  - OpenAPI 3.0 / Swagger UI |
                                  |  - Proxies: /auth, /orgs    |
                                  +-------+--------------+------+
                                          |              |
                      Internal HTTP (4001)|              | Internal HTTP (4002)
                                          v              v
            +-------------------------------+  +-------------------------------+
            |  Auth Microservice (`auth`)   |  | Organizations (`organizations`)|
            |  Port: 4001                   |  | Port: 4002                    |
            |  - Identity, JWT & Refresh    |  | - Multi-Tenant Organizations  |
            |  - Token Family Reuse Det.    |  | - Memberships & Tenant RBAC   |
            |  - Session Management         |  | - Critical Owner Safeguards   |
            |  - Password Reset & Verify    |  | - Cryptographic Invitations   |
            |  - Sequelize ORM + Migrations |  | - Settings & Tx Outbox Events |
            +---------------+---------------+  +---------------+---------------+
                            |                                  |
                            |                                  |
          +-----------------+----------------------------------+------------------+
          |                                  |                                    |
          v                                  v                                    v
   [Relational Storage]            [Message Broker: AMQP]             [Fast Cache & Sessions]
          |                                  |                                    |
+---------+-------+                 +--------+-------+                   +--------+-------+
|  PostgreSQL 17  |                 |  RabbitMQ 3.13 |                   |    Redis 7     |
| (auth_*, org_*) |                 | (Topic Exch.)  |                   | (Cluster/Node) |
+-----------------+                 +----------------+                   +----------------+
```

---

## 3. The 23 Planned Microservices Taxonomy

The architecture decomposes enterprise capabilities into 23 specialized microservices grouped across 6 functional domains:

### 3.1. Core Identity & Governance
1. **API Gateway (`gateway`)** &mdash; Central edge router, SSL termination, request throttling, and correlation propagation. *(Implemented in Module 1)*
2. **Auth Service (`auth-service`)** &mdash; Multi-factor authentication, OAuth2/OIDC, JWT issuance and revocation. *(Implemented in Module 2)*
3. **Organization Service (`organizations-service`)** &mdash; Multi-tenancy, memberships, owner safeguards, invitations, settings. *(Implemented in Module 3)*
4. **Audit & Compliance Service (`audit-service`)** &mdash; Immutable audit trails, change logs, and regulatory compliance records.

### 3.2. Commercial Operations
5. **Customer Service (`customer-service`)** &mdash; Customer 360, credit limits, addresses, and engagement history. *(Planned Module 4)*
6. **Vendor Service (`vendor-service`)** &mdash; Supplier management, purchase terms, and vendor performance scoring.
7. **Catalog Service (`catalog-service`)** &mdash; Product items, variants, SKUs, barcode mappings, and pricing tiers.
8. **Inventory Service (`inventory-service`)** &mdash; Stock levels, multi-warehouse tracking, low-stock triggers, batch/expiry.
9. **Order Service (`order-service`)** &mdash; Sales orders, purchase orders, approval workflows, and order state machines.

### 3.3. Financial & Legal Operations
10. **Invoicing Service (`invoice-service`)** &mdash; GST tax invoices, credit/debit notes, e-way bills, and recurring billing.
11. **Payment Service (`payment-service`)** &mdash; Payment gateway integrations (UPI, Cards, NetBanking), refunds, payouts.
12. **Tax Engine (`tax-service`)** &mdash; Indian GST calculation (CGST, SGST, IGST, UTGST), HSN/SAC code classification, GSTR filings.
13. **Accounting & Ledger (`accounting-service`)** &mdash; Double-entry bookkeeping, chart of accounts, trial balance, P&L, balance sheet.
14. **Banking Service (`banking-service`)** &mdash; Bank account aggregators, auto-reconciliation, and statements parser.
15. **Payroll Service (`payroll-service`)** &mdash; Employee payroll, salary structures, PF/ESI deductions, and payslip generation.

### 3.4. Communication & Documents
16. **Document Service (`document-service`)** &mdash; High-throughput PDF rendering, digital signatures, and invoice templating.
17. **Notification Service (`notification-service`)** &mdash; Multi-channel messaging (WhatsApp Business API, Email, SMS).
18. **File Storage Service (`storage-service`)** &mdash; S3-compatible asset management, attachment indexing, and presigned URLs.

### 3.5. Intelligence & Search
19. **Search Service (`search-service`)** &mdash; Full-text index across catalog, invoices, and customers using search vectors.
20. **Analytics & BI (`analytics-service`)** &mdash; Aggregated metrics, revenue reporting, inventory turnover, and cash flow forecasts.
21. **AI Assistant (`ai-service`)** &mdash; LLM-assisted invoice extraction, natural language ledger queries, demand forecasting.

### 3.6. Integration & Extensibility
22. **Integration Service (`integration-service`)** &mdash; Webhooks, third-party connectors (Shopify, Amazon, Tally, Zoho).
23. **Workflow Engine (`workflow-service`)** &mdash; Event-triggered custom business automation rules and approval ladders.

---

## 4. Current State: Module 9 Completion

| Component | Status | Technology | Responsibility |
| :--- | :--- | :--- | :--- |
| **Monorepo** | Active | npm Workspaces | Project workspace isolation (`apps/*`, `packages/*`) |
| **API Gateway** | Active | Express 4, Node.js 24 | Central entry point, Helmet, CORS, Rate limiting, Pino logging, Swagger UI, `/health`, `/ready`, 8 Service proxies |
| **Auth Microservice** | Active | Express 4, Sequelize, Node 24 | Identity, registration, login, refresh rotation, reuse detection, session revocation, password reset |
| **Organizations Microservice** | Active | Express 4, Sequelize, Node 24 | Multi-tenancy, memberships, owner invariant safeguards, invitations, settings, transactional outbox |
| **Access Control Microservice** | Active | Express 4, Sequelize, Node 24 | Enterprise RBAC, 68 permissions, 6 system roles, custom tenant roles, two-tier caching, dynamic evaluation |
| **Customers Microservice** | Active | Express 4, Sequelize, Node 24 | Customer MDM, sequential `CUS-XXXXXX` codes, contacts, multi-address, tags, credit limits, duplicate detection |
| **Products Microservice** | Active | Express 4, Sequelize, Node 24 | Product & service catalogue, sequential `PRD-XXXXXX` SKUs, categories, UOMs, GST slabs, price history |
| **Invoices Microservice** | Active | Express 4, Sequelize, Node 24 | B2B GST invoicing, sequential `INV-XXXXXX` issuance, tax snapshots, exact decimal math, PDF rendering |
| **Payments Microservice** | Active | Express 4, Sequelize, Node 24 | Manual payments, sequential `PAY-XXXXXX` references, multi-invoice allocation, reversals, refunds, receipts |
| **Reconciliation Microservice** | Active | Express 4, Sequelize, Node 24 | Bank account config, CSV parsing & mapping, transaction deduplication, 5-rule matching engine, sessions, exceptions |
| **Web Frontend** | Active | React 18, Vite 6, Tailwind CSS | Modular UI shell with Auth, Org, Customers, Products, Invoices, Payments, and Reconciliation Portals |
| **Shared Library** | Active | `@vyapaar/shared` (ESM) | Standard AppErrors, structured logger, CloudEvents envelopes, Zod validation, Money fixed-point math |
| **PostgreSQL** | Running | PostgreSQL 16/17 | Relational storage layer with health check (`127.0.0.1:5433` -> `5432`) |
| **Redis** | Running | Redis 7 Alpine | In-memory cache & pub/sub with health check (`127.0.0.1:6379`) |
| **RabbitMQ** | Running | RabbitMQ 3.13 Management | Event broker with health check (`127.0.0.1:5672`, UI `15672`) |
| **Git Version Control**| Active | Git | Branches `main`, `develop`, `module-00` through `module-09-reconciliation` |
