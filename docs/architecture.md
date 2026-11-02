# Vyapaar NextGEN &mdash; System Architecture Document

## 1. Executive Summary

Vyapaar NextGEN is an enterprise-grade, distributed, event-driven commerce and ERP platform designed to handle end-to-end multi-tenant business operations including catalog management, inventory control, automated GST invoicing, multi-channel payment reconciliation, and compliance.

The platform is designed around a decoupled, domain-driven microservices architecture consisting of **23 targeted services**, backed by a resilient messaging bus and scalable data layer.

> **Implementation Scope Notice (Module 0):**
> Currently, the platform is in **Module 0 (Project Foundation)**. Only the monorepo foundation, API Gateway skeleton, shared contracts library (`@vyapaar/shared`), React frontend shell, and baseline containerized infrastructure (PostgreSQL, Redis, RabbitMQ) are provisioned. The 23 domain microservices will be implemented incrementally in subsequent modules.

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
                                  |  - Auth validation & CORS   |
                                  |  - Request logging / Trace  |
                                  |  - Central routing / Proxy  |
                                  +--------------+--------------+
                                                 |
         +---------------------------------------+---------------------------------------+
         |                                       |                                       |
         v                                       v                                       v
  [Synchronous REST/gRPC]              [Message Broker: AMQP]                [Fast Cache & Sessions]
         |                                       |                                       |
+--------+-------+                      +--------+-------+                      +--------+-------+
| Microservices  | <==================> |  RabbitMQ 3.13 | <==================> |    Redis 7     |
| (23 Planned)   |    Domain Events     | (Topic Exch.)  |   Distributed Cache  | (Cluster/Node) |
+--------+-------+                      +----------------+                      +----------------+
         |
         v
+----------------+
|  PostgreSQL 16 | (Database-Per-Service or Isolated Schemas)
+----------------+
```

---

## 3. The 23 Planned Microservices Taxonomy

The architecture decomposes enterprise capabilities into 23 specialized microservices grouped across 6 functional domains:

### 3.1. Core Identity & Governance
1. **API Gateway (`gateway`)** &mdash; Central edge router, SSL termination, request throttling, and correlation propagation. *(Foundation in Module 0)*
2. **Auth Service (`auth-service`)** &mdash; Multi-factor authentication, OAuth2/OIDC, JWT issuance and revocation.
3. **Organization Service (`org-service`)** &mdash; Multi-tenancy, branches, fiscal calendars, and role-based permissions (RBAC).
4. **Audit & Compliance Service (`audit-service`)** &mdash; Immutable audit trails, change logs, and regulatory compliance records.

### 3.2. Commercial Operations
5. **Customer Service (`customer-service`)** &mdash; Customer 360, credit limits, addresses, and engagement history.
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

## 4. Current State: Module 0 Foundation

| Component | Status | Technology | Responsibility |
| :--- | :--- | :--- | :--- |
| **Monorepo** | Active | npm Workspaces | Project workspace isolation (`apps/*`, `packages/*`) |
| **API Gateway** | Active | Express 4, Node.js 24 | Central entry point, security headers (Helmet), health check (`/health`) |
| **Web Frontend** | Active | React 18, Vite 6, Tailwind CSS | Modular UI shell with welcome dashboard |
| **Shared Library** | Active | `@vyapaar/shared` (ESM) | Standard AppErrors, structured logger, CloudEvents envelopes, Zod validation |
| **PostgreSQL** | Running | PostgreSQL 16 Alpine | Relational storage layer with health check (`127.0.0.1:5432`) |
| **Redis** | Running | Redis 7 Alpine | In-memory cache & pub/sub with health check (`127.0.0.1:6379`) |
| **RabbitMQ** | Running | RabbitMQ 3.13 Management | Event broker with health check (`127.0.0.1:5672`, UI `15672`) |
| **23 Microservices**| Planned | Node.js / TypeScript / Go | To be introduced sequentially in Modules 1 through 10 |

