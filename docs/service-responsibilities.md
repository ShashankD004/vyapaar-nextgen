# Service Responsibilities & Domain Boundaries

This document defines the exact boundary, ownership, key operations, and phase assignment for each service in the Vyapaar NextGEN platform.

---

## 1. Module Scope Matrix

| Service Name | Package / Location | Phase | Status | Primary Responsibilities |
| :--- | :--- | :--- | :--- | :--- |
| **API Gateway** | `apps/api/gateway` | Module 0 | **Implemented** | Central routing, CORS, Helmet, correlation tracking, `/health` |
| **Web Frontend** | `apps/web` | Module 0 | **Implemented** | Single-page UI, layout shells, gateway health display |
| **Shared Package** | `packages/shared` | Module 0 | **Implemented** | Standard errors, structured logger, CloudEvents envelopes, Zod primitives |
| **Auth Service** | `apps/api/services/auth` | Module 1 | Planned | Identity management, MFA, JWT generation, password hashing |
| **Organization Service** | `apps/api/services/org` | Module 1 | Planned | Multi-tenant organization boundaries, branch definitions, RBAC policies |
| **Customer Service** | `apps/api/services/customer` | Module 2 | Planned | Customer master record, contact details, GSTIN verification, credit limits |
| **Vendor Service** | `apps/api/services/vendor` | Module 2 | Planned | Supplier records, procurement agreements, bank details, vendor ledger links |
| **Catalog Service** | `apps/api/services/catalog` | Module 3 | Planned | Products, HSN codes, tax slabs, variant matrix, unit of measures (UoM) |
| **Inventory Service** | `apps/api/services/inventory` | Module 3 | Planned | Multi-warehouse stock tracking, reservations, batch/serial tracking, transfers |
| **Order Service** | `apps/api/services/order` | Module 4 | Planned | Sales & purchase order lifecycles, approval workflows, fulfillment status |
| **Invoicing Service** | `apps/api/services/invoice` | Module 4 | Planned | Tax invoice generation, e-Invoicing (IRN), e-Way bills, credit notes |
| **Payment Service** | `apps/api/services/payment` | Module 5 | Planned | Gateway integration (Razorpay/Cashfree), webhook processing, settlement |
| **Accounting Service** | `apps/api/services/accounting` | Module 5 | Planned | Automated journal entries, chart of accounts, P&L, balance sheet |
| **Tax Service** | `apps/api/services/tax` | Module 6 | Planned | Real-time GST calculation, reverse charge mechanism, GSTR-1/3B summaries |
| **Banking Service** | `apps/api/services/banking` | Module 6 | Planned | Open banking APIs, bank statement parsers, auto-reconciliation rules |
| **Payroll Service** | `apps/api/services/payroll` | Module 7 | Planned | Employee compensation, attendance sync, PF/ESI/TDS deductions |
| **Document Service** | `apps/api/services/document` | Module 7 | Planned | Headless PDF rendering, print templates, invoice watermarking, digital signing |
| **Notification Service** | `apps/api/services/notification` | Module 8 | Planned | WhatsApp Business API, SMS triggers, transactional email delivery |
| **Storage Service** | `apps/api/services/storage` | Module 8 | Planned | S3/MinIO file uploads, virus scanning, presigned access URLs |
| **Search Service** | `apps/api/services/search` | Module 9 | Planned | High-speed full text indexing, fuzzy search across catalog and invoices |
| **Analytics Service** | `apps/api/services/analytics` | Module 9 | Planned | Real-time revenue dashboards, cash flow velocity, dead-stock analytics |
| **Audit Service** | `apps/api/services/audit` | Module 9 | Planned | Append-only event logs, tamper detection, regulatory audit compliance |
| **Workflow Service** | `apps/api/services/workflow` | Module 10 | Planned | Business process automation, custom triggers, rule evaluation engine |
| **AI Assistant Service** | `apps/api/services/ai` | Module 10 | Planned | Invoice receipt OCR, conversational analytics, predictive inventory restocking |
| **Integration Service** | `apps/api/services/integration` | Module 10 | Planned | External ERP/e-commerce connectors (Shopify, Amazon, WooCommerce, Tally) |

---

## 2. Core Service Boundaries Detailed

### 2.1. API Gateway (`apps/api/gateway`) &mdash; Implemented in Module 0
- **Boundary**: Edge boundary facing public web traffic.
- **Responsibilities**:
  - Enforce TLS/HTTPS termination and HTTP security headers via `helmet`.
  - Validate and normalize CORS requests from `apps/web`.
  - Inject distributed tracing identifiers (`x-correlation-id`).
  - Provide structured logging and standardized JSON error formatting.
  - Expose operational health checks at `/health`.
  - Reverse proxy future microservice traffic (REST/WebSockets).
- **Constraints**: Contains no business domain rules or database models.

### 2.2. Shared Foundation (`packages/shared`) &mdash; Implemented in Module 0
- **Boundary**: Internal cross-cutting contracts and utility package.
- **Responsibilities**:
  - Export standard operational `AppError` hierarchies (`BadRequestError`, `NotFoundError`, etc.).
  - Export structured `Logger` utility with JSON output and metadata binding.
  - Export CloudEvents v1.0 `createEventEnvelope` and `validateEventEnvelope` utilities.
  - Export Zod validation primitives (UUID, Email, Phone, Indian GSTIN, Indian PAN, Pagination).
- **Constraints**: Absolutely no domain database entities, ORM models, or business logic.

### 2.3. Web Frontend (`apps/web`) &mdash; Implemented in Module 0
- **Boundary**: User interface client layer.
- **Responsibilities**:
  - Modern React 18 single-page app bundled with Vite 6.
  - Tailwind CSS styling system.
  - Modular directory architecture (`components`, `layouts`, `routes`, `features`, `hooks`, `services`).
  - Live API Gateway health polling and presentation.
- **Constraints**: No direct database connections; all communication transits the API Gateway.

