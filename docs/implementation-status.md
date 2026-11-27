# Implementation Status & Roadmap

## 1. Project Phase Tracker

| Phase | Description | Status | Target Scope |
| :--- | :--- | :--- | :--- |
| **Module 0** | **Project Foundation** | **COMPLETE** | Monorepo, Shared package, Gateway skeleton, Web shell, Docker stack, Initial Docs |
| **Module 1** | **Git Workflow & API Gateway** | **COMPLETE** | Git repository initialized, 4-tier branch strategy, Complete Express API Gateway (Helmet, CORS, Rate Limit, Pino, Swagger UI, Readiness, Header Sanitizer) |
| **Module 2** | **Authentication Microservice & Gateway Integration** | **COMPLETE** | Auth Microservice (`apps/api/services/auth`), PostgreSQL + Sequelize, JWT + Refresh Token Rotation, Reuse Detection, Session Revocation, Password Reset, Gateway Proxying, 31 Vitest Security Tests |
| **Module 3** | **Organizations Microservice & Multi-Tenancy** | **COMPLETE** | Organizations Microservice (`apps/api/services/organizations`), PostgreSQL multi-tenant schema, Owner/Admin/Member RBAC, Owner Safeguards, Cryptographic Invitations, Settings, Transactional Outbox, Gateway Proxying, 21 Vitest Tests |
| **Module 4** | **Access Control Microservice (RBAC & Permissions)** | **COMPLETE** | Access Control Microservice (`apps/api/services/access-control`), 32 Granular Permissions Catalogue, 6 Seeded System Roles, Custom Tenant Roles, Invariant & Privilege Escalation Safeguards, Redis/Memory Permission Cache, Authorization Engine & Middleware, Gateway Proxying, Frontend useAuthorization Hook & Can Component, 30 Vitest Tests |
| **Module 5** | **Customers Microservice (Customer MDM)** | **COMPLETE** | Customers Microservice (`apps/api/services/customers`, Port 4004), PostgreSQL 9-table multi-tenant schema, Concurrency-safe `CUS-XXXXXX` codes, Contacts, Multi-Address Registry, Tags, Credit Terms Policy, Duplicate Detection, Notes & Activity Timeline, Bulk Idempotent Ingestion, Deny-by-Default RBAC & RabbitMQ Suspension Consumer, Gateway Proxying, React Customer Dashboard & 360 Detail Portal, Dockerfile, 25 Vitest Tests |
| **Module 6** | **Products Microservice (Catalogue)** | **COMPLETE** | Products Microservice (`apps/api/services/products`, Port 4005), 8-table multi-tenant catalog schema (`products`, `product_categories`, `units_of_measurement`, `product_tax_categories`, `product_price_history`, `product_activity`, `product_sku_sequences`, `outbox_events`), 17 `products.*` RBAC permissions, concurrency-safe `PRD-XXXXXX` SKUs, nested categories & GST/HSN classification, immutable price history, cost redaction (`products.cost.read`), transactional CloudEvents outbox, Gateway `/api/v1/products` proxy (`activeServicesCount: 5`), React Catalogue UI (`/products`), Dockerfile, 11 Vitest Tests |
| **Module 7** | **Invoices Microservice (B2B GST Invoicing)** | **COMPLETE** | Invoices Microservice (`apps/api/services/invoices`, Port 4006), 8-table schema (`invoices`, `invoice_lines`, `invoice_number_sequences`, `invoice_status_history`, `invoice_tax_snapshots`, `invoice_activity`, `outbox_events`, `processed_events`), exact BigInt fixed-point decimal engine (`@vyapaar/shared/money`) with ISO currency precision (`JPY`=0, `KWD`=3, `INR`=2), configurable concurrency-safe sequential numbering (`/numbering-config`), draft edit/preview/delete & immutable issuance snapshots, controlled void/revise & PDF 1.4 rendering, idempotent settlement consumer, Gateway `/api/v1/invoices` proxy (`activeServicesCount: 6`), React Invoices UI (`/invoices`) + React Testing Library tests, Dockerfile |
| **Module 8** | **Payments Microservice (Payments & Settlement)** | **COMPLETE** | Payments Microservice (`apps/api/services/payments`, Port 4007), 8-table schema (`payments`, `payment_allocations`, `payment_reversals`, `payment_refunds`, `payment_activity`, `payment_reference_sequences`, `outbox_events`, `processed_events`), concurrency-safe `PAY-XXXXXX` references, multi-invoice allocations, partial settlement & unallocated tracking, controlled reversals & refunds, exact BigInt decimal math, Transactional Outbox CloudEvents v1.0, Gateway `/api/v1/payments` proxy (`activeServicesCount: 7`), React Payments UI (`/payments`), 19 backend Vitest tests + 6 frontend RTL tests, Dockerfile |
| **Module 9** | **Reconciliation Microservice (Bank Statement Matching)** | **COMPLETE** | Reconciliation Microservice (`apps/api/services/reconciliation`, Port 4008), 10-table schema (`bank_accounts`, `bank_statements`, `bank_transactions`, `reconciliation_sessions`, `reconciliation_matches`, `reconciliation_exceptions`, `reconciliation_activity`, `reconciliation_sequences`, `outbox_events`, `processed_events`), 11 new permissions (68 master catalogue total), masked bank accounts, robust CSV parser with column mapping and balance discrepancy validation, deterministic SHA-256 transaction hash deduplication, 5-tier explainable matching engine (Rules 1-5) with 0-100 confidence scoring, interactive manual matching split-view, session lifecycle with strict separation of duties, discrepancy exception registry with assignment and resolution notes, payment reversal compensation consumer, Transactional CloudEvents Outbox, Gateway `/api/v1/reconciliation` proxy (`activeServicesCount: 8`), React Reconciliation UI (`/reconciliation`), 25 backend Vitest tests + 5 frontend RTL tests, Dockerfile |
| **Module 10** | **Collections Intelligence & Cash Recovery Microservice** | **COMPLETE** | Collections Microservice (`apps/api/services/collections`, Port 4009), 10-table schema (`collection_cases`, `collection_tasks`, `collection_activities`, `collection_promises`, `collection_disputes`, `collection_rules`, `collection_rule_executions`, `collection_case_history`, `collection_sequences`, `outbox_events`, `processed_events`), explainable 0-100 prioritization scoring across 6 factor weights, 6-bucket receivables aging analysis (`not_yet_due`, `1_30`, `31_60`, `61_90`, `91_120`, `over_120`) with strict currency isolation, promise-to-pay lifecycle evaluated against authoritative payment allocations, 8-reason billing dispute workflow with non-destructive resolution outcomes, automated collection rules engine with idempotency keys, transactional CloudEvents outbox, inbound AMQP event consumer, API Gateway proxy (`activeServicesCount: 9`), React Collections UI (`/collections`), 23 backend Vitest tests + 5 frontend RTL tests, Dockerfile |
| **Module 11** | **Communications Microservice (Multi-Channel & TRAI Compliance)** | **COMPLETE** | Communications Microservice (`apps/api/services/communications`, Port 4010), 8-table schema (`communication_templates`, `communication_requests`, `communication_delivery_attempts`, `customer_communication_preferences`, `communication_activities`, `communication_sequences`, `outbox_events`, `processed_events`), multi-channel dispatch engine (Email, SMS, WhatsApp), TRAI quiet-hours compliance (21:00-08:00 IST Asia/Kolkata), multilingual localization with Kannada (ಕನ್ನಡ), English, and Hindi, customer opt-in/opt-out consent tracking, provider signature verification, transactional CloudEvents outbox, inbound AMQP consumer, API Gateway proxy (`activeServicesCount: 10`), React Communications UI (`/communications`), 24 backend Vitest tests + 5 frontend RTL tests, Dockerfile |
| **Module 12** | **Cash Recovery Copilot & Intelligence Microservice** | **COMPLETE** | Intelligence Microservice (`apps/api/services/intelligence`, Port 4011), 9-table schema (`customer_intelligence_profiles`, `invoice_risk_assessments`, `recovery_forecasts`, `intelligence_recommendations`, `copilot_conversations`, `copilot_messages`, `intelligence_feedback`, `outbox_events`, `processed_events`), explainable 6-factor 0-100 invoice risk scoring, payment behavior profiling, cash recovery forecasting with strict currency isolation, what-if scenario simulator, Cash Recovery Copilot conversational engine grounded in ledger data with prompt injection defense, transactional CloudEvents outbox, inbound AMQP consumer, Gateway proxy (`activeServicesCount: 11`), React Intelligence UI (`/intelligence`), 19 backend Vitest tests + 6 frontend RTL tests, Dockerfile |
| **Module 13** | **Audit Microservice (Tamper-Evident Ledger)** | **COMPLETE** | Audit Microservice (`apps/api/services/audit`, Port 4012), 4-table immutable schema (`audit_events`, `audit_integrity_checkpoints`, `outbox_events`, `processed_events`), strict append-only immutability invariant (zero UPDATE/DELETE), SHA-256 cryptographic hash-chaining linking every event to previous tenant hash, recursive server-side redaction (passwords, JWTs, API keys, bank details, card numbers, PAN), stream integrity verification engine, self-auditing compliance export (CSV/JSON), inbound AMQP domain consumer, Gateway `/api/v1/audit` proxy (`activeServicesCount: 12`), React Audit UI (`/audit`), 22 backend Vitest tests + 6 frontend RTL tests, Dockerfile |
| **Module 14** | **Notifications Microservice (In-App Alert Center & Preferences)** | **COMPLETE** | Notifications Microservice (`apps/api/services/notifications`, Port 4013), 4-table schema (`notifications`, `notification_preferences`, `outbox_events`, `processed_events`), role-based recipient resolution engine, delivery preference filtering (categories, priority thresholds, quiet hours), unread badge tracking, mark-as-read & archive workflows, Transactional Outbox CloudEvents v1.0, inbound AMQP event consumer across all business domains, Gateway `/api/v1/notifications` proxy (`activeServicesCount: 13`), React Notification Center UI (`/notifications`) & Global Notification Bell dropdown, Dockerfile, 16 backend Vitest tests + 5 frontend RTL tests |
| **Module 15** | **Access Control Service Hardening (RBAC & Tenant Isolation)** | **COMPLETE** | Access Control Microservice (`apps/api/services/access-control`, Port 4003), 103 granular permissions catalogue, 7 system roles (including Super Admin boundary), bulk role synchronization (`PUT /users/:userId/roles`), comprehensive effective access breakdown (`GET /me/effective-access`), resource-level authorization helper (`hasResourceAccess`), colon/dot permission normalizer, last-owner invariant protection, Redis/memory permission cache invalidation, audit event integration, React Access Control UI (`/access-control`) & Access Denied experience (`/access-denied`), 39 backend Vitest tests + 5 frontend RTL tests |
| **Module 16** | **Products Service Hardening (Catalogue & Pricing)** | **COMPLETE** | Products Microservice (`apps/api/services/products`, Port 4005), physical inventory boundaries (`track_inventory`, `reorder_level`), exact decimal pricing (`DECIMAL(18, 2)`), category DAG cycle prevention, bulk import preview & execution with duplicate strategies (`reject_duplicates`, `skip_existing`, `update_existing`), RFC 4180 CSV / JSON export with cost redaction, immutable invoice snapshot protection, 18 backend Vitest tests + 5 frontend RTL tests |
| **Module 17** | **Credit Notes Service (GST Adjustments & Lifecycle)** | **COMPLETE** | Credit Notes Microservice (`apps/api/services/credit-notes`, Port 4014), 9-table PostgreSQL schema, exact BigInt decimal engine with tax-inclusive/exclusive & CGST/SGST/IGST splits, partial & full credit notes with line-level & invoice-level over-credit prevention, dual-control approval workflow, concurrency-safe `CN-FYXXXX-XXXXXX` numbering, PDF 1.4 snapshot rendering, Transactional Outbox `credit_note.applied.v1` integration with Invoices Service, Gateway `/api/v1/credit-notes` proxy (`activeServicesCount: 14`), React Credit Notes UI (`/credit-notes`), Dockerfile, 7 backend integration tests + 3 frontend RTL tests |
| **Module 18** | **Exports Service (Async Multi-Format & Security)** | **COMPLETE** | Exports Microservice (`apps/api/services/exports`, Port 4015), 3-table PostgreSQL schema (`export_jobs`, `outbox_events`, `processed_events`), asynchronous chunked background queue, CSV/XLSX/PDF/JSON generation, CWE-1236 spreadsheet formula injection neutralization, column-level RBAC redaction, SHA-256 checksums & time-limited tenant-isolated storage, Gateway `/api/v1/exports` proxy (`activeServicesCount: 15`), React Exports UI (`/exports`), Dockerfile, 5 backend integration tests + 4 frontend RTL tests |
| **Module 19** | **Reporting Service (Enterprise Financial & Operational Reports)** | **COMPLETE** | Reporting Microservice (`apps/api/services/reporting`, Port 4017), 5-table PostgreSQL schema (`report_definitions`, `report_executions`, `report_schedules`, `outbox_events`, `processed_events`), 14 system report definitions across 6 categories, exact BigInt currency-isolated aggregations (`@vyapaar/shared/money`), 6-bucket AR ageing in `Asia/Kolkata`, pure Node.js CSV/OOXML XLSX/PDF 1.4/JSON formatters with CWE-1236 protection, recurring schedule engine, Gateway `/api/v1/reports` & `/api/v1/reporting` proxy (`activeServicesCount: 16`), React Reporting UI (`/reports`), Dockerfile, 4 backend test suites + 2 frontend RTL tests |
| **Module 20** | **Workflow Service (Approvals, Orchestration & SLA Governance)** | **COMPLETE** | Workflow Microservice (`apps/api/services/workflow`, Port 4020), 7-table PostgreSQL schema (`workflow_definitions`, `workflow_instances`, `workflow_tasks`, `workflow_decisions`, `workflow_history`, `outbox_events`, `processed_events`), immutable definition versioning, constrained declarative conditions with exact BigInt decimal comparison, dual-control separation of duties & decision-time Access Control revalidation, sequential & parallel quorum approvals, SLA deadline escalation, authorized downstream domain-action adapters, Gateway `/api/v1/workflows` proxy (`activeServicesCount: 17`), React Workflow UI (`/workflows`), Dockerfile, 4 backend test suites + 2 frontend RTL tests |
| **Module 21** | **File Storage Service (Private Vault, Integrity & Quotas)** | **COMPLETE** | File Storage Microservice (`apps/api/services/file-storage`, Port 4021), 7-table PostgreSQL schema (`file_records`, `file_versions`, `upload_sessions`, `file_shares`, `file_access_logs`, `outbox_events`, `processed_events`), Local & S3-compatible storage provider abstraction, magic-byte signature validation & executable blocking, explicit malware scan status (`scan_unavailable` / `scan_quarantined`), SHA-256 integrity checks, immutable financial PDF & legal hold protection, quota enforcement, Gateway `/api/v1/files` & `/api/v1/storage` proxy (`activeServicesCount: 18`), React File Vault UI (`/files`), Dockerfile, 4 backend test suites + 1 frontend RTL test |
| **Module 22** | **Subscriptions Service (SaaS Plans, Entitlements & Billing)** | **COMPLETE** | Subscriptions Microservice (`apps/api/services/subscriptions`, Port 4022), 8-table PostgreSQL schema (`subscription_plans`, `subscriptions`, `subscription_entitlements`, `subscription_usage_records`, `subscription_billing_records`, `subscription_history`, `outbox_events`, `processed_events`), 4 configurable plans (`starter`, `growth`, `professional`, `enterprise`), exact BigInt GST & proration math, trial abuse guard, authoritative payment-confirmation activation & idempotent deduplication, end-of-cycle downgrade preserving records, idempotent file storage usage sync, Gateway `/api/v1/subscriptions` proxy (`activeServicesCount: 19`), React Billing UI (`/subscriptions`), Dockerfile, 3 backend test suites + 2 frontend RTL tests |
| **Module 23** | **Platform Admin Service (SaaS Governance, Break-Glass & Operations)** | **COMPLETE** | Platform Admin Microservice (`apps/api/services/platform-admin`, Port 4023), 12-table PostgreSQL schema, 8 platform-only roles & 18 `platform.*` permissions strictly isolated from tenant roles, organization suspension/reactivation via Organizations API, versioned feature flags with deterministic rollout & rollback, secret-masked configuration, live service health monitor, support cases, dual-control break-glass with scope & expiry checks, security incident tracking, Gateway `/api/v1/admin` & `/api/v1/platform-admin` proxy (`activeServicesCount: 20`), React Platform Admin UI (`/platform-admin/dashboard`), Dockerfile, 4 backend security/integration tests + 2 frontend RTL tests |
| **Module 24** | **MySQL 8.x Database Integration & System Stabilization** | **COMPLETE** | Verified live MySQL `8.0.45` connectivity (`vyapaar_nextgen` on `localhost:3306`) via `mysql2` and Sequelize, dialect-agnostic `database.js`/`env.js` support across all microservices, `DECIMAL(18,2)` / `BIGINT` financial precision preserved, `.env` credential isolation, full monorepo regression suite passing |
| **Phase 25** | **Production Readiness, Cloud Deployment & SaaS Launch Plan** | **COMPLETE (PLAN & CI/CD)** | Production readiness audit matrix, GitHub Actions CI/CD (`.github/workflows/ci-cd.yml`), `.env.staging.example` & `.env.production.example`, AWS `ap-south-1` architecture, cost estimate, backup/DR (RPO 5m / RTO 30m), and rollback plan (`docs/deployment/production-readiness-and-cloud-plan.md`). Cloud provisioning awaiting explicit user approval. |
| **Phase 25.1** | **Managed Cloud Hosting Evaluation & Private Beta Prep** | **COMPLETE (PREPARED)** | Railway vs Render vs DO evaluation, Railway recommended (~\$35–\$75/mo), private beta architecture, invite-only security & mock-provider guardrails (`docs/deployment/phase-25.1-managed-hosting-beta-plan.md`). Awaiting explicit user approval to provision. |
| **Phase 25 (Local)** | **Local Project Completion & Stabilization** | **COMPLETE** | Fixed `docker-compose.yml` YAML validation (`COMPOSE_VALID=0`), verified local MySQL `8.0.45` (`vyapaar_nextgen`), verified all 20 active services + Gateway + `@vyapaar/web` (1,710 modules) locally with zero paid cloud dependencies. |
| **Phase 26** | **Complete Missing Services & System Integration** | **COMPLETE** | Implemented Imports (`4018`, resolved `4014` conflict), Analytics (`4016`), and Forecasting (`4019`, resolved `4013` conflict). Enabled all 23 microservices in API Gateway (`activeServicesCount: 23`). |

---

## 2. Module 16 Completion Audit Checklist

### 2.1. Version Control & Git Strategy
- [x] Dedicated branch `module-16-products-hardening` branched cleanly from latest verified `develop`.
- [x] Modules 0–15 verified and preserved without regression.
- [x] Monorepo workspace configuration preserved.
- [x] Zero sensitive files committed.

### 2.2. Products Hardening Architecture (`apps/api/services/products`)
- [x] Reused existing microservice `apps/api/services/products/` on Port 4005 with zero duplicate services or duplicate tables.
- [x] Added `track_inventory` (boolean, default false) and `reorder_level` (integer, nullable) with migration `20261116000001-harden-products-table.cjs` and index.
- [x] Enforced exact decimal precision `DECIMAL(18, 2)` for selling price and purchase cost.
- [x] Multi-level category hierarchy with self-parenting and circular loop cycle prevention.
- [x] Deletion safeguards preventing removal of categories with child subcategories or assigned products.
- [x] Bulk import preview API (`POST /api/v1/products/import/preview`) validating rows and detecting intra-batch & database duplicate SKUs without DB writes.
- [x] Bulk import execution API (`POST /api/v1/products/import`) supporting `reject_duplicates`, `skip_existing`, and `update_existing` strategies.
- [x] Catalog export API (`GET /api/v1/products/export`) supporting CSV (RFC 4180) and JSON with tenant isolation and purchase cost redaction.
- [x] Published CloudEvents v1.0 standard events (`product.import.completed.v1`, `product.exported.v1`, `product.price.changed.v1`).
- [x] Preserved downstream accounting immutability: invoice line items snapshot product details at issuance and are never altered by catalog changes.
- [x] Web frontend: `ProductDashboard` with 5 metrics including inventory tracking, `ProductImportModal` with Karnataka demo CSV loader, Export CSV button, Inventory Tracking fields in `CreateProductModal`, `EditProductModal`, `ProductList`, and `ProductDetail`.
- [x] Fictional Indian names and Karnataka businesses used exclusively (*Demo Cauvery Components*, *Demo Sahyadri Engineering*, *Demo Malnad Agro Traders*, *Kavya Hegde*, *Sahana Murthy*).
- [x] 18 backend Vitest tests (100% passing) + 5 frontend React Testing Library tests (100% passing).

---

## 3. Module 15 Completion Audit Checklist

### 2.1. Version Control & Git Strategy
- [x] Dedicated branch `module-15-access-control-hardening` branched cleanly from latest verified `develop`.
- [x] Modules 0–14 verified and preserved without regression.
- [x] Monorepo workspace configuration preserved.
- [x] Zero sensitive files committed (no `.env`, secrets, or credentials).

### 2.2. Access Control Hardening Architecture
- [x] Reused existing microservice `apps/api/services/access-control/` on Port 4003 with zero duplicate services or duplicate tables.
- [x] Expanded master permission catalogue to 103 granular permissions with seamless colon (`:`) and dot (`.`) normalization.
- [x] Defined 7 system roles including distinct Super Admin role strictly bounded from tenant financial ledgers.
- [x] Implemented bulk user role replacement API (`PUT /users/:userId/roles`) with privilege escalation guards and last-owner protection.
- [x] Implemented detailed effective access breakdown endpoint (`GET /me/effective-access`).
- [x] Implemented member access roster endpoint (`GET /assignments/members`).
- [x] Implemented resource-level authorization helper (`hasResourceAccess`) validating tenant ownership, record status, and permissions.
- [x] Implemented `requireRole` and `requireResourceOwnership` middleware factories.
- [x] Implemented instant cache invalidation on role changes and permission alterations.
- [x] Added `USER_ROLES_SYNCHRONIZED` and `ACCESS_DENIED` security audit events with CloudEvents v1.0 outbox publishing.
- [x] Web frontend: `RolesPermissionsPage` (`/access-control`), `CustomRoleModal`, `UserAccessManagementModal`, `AccessDeniedPage` (`/access-denied`), and header navigation link.
- [x] Fictional Indian names and Karnataka businesses used exclusively in demo sample data (*Kavya Hegde*, *Raghavendra Gowda*, *Nandini Shetty*, *Meghana Bhat*, *Sahana Murthy*).
- [x] 39 backend Vitest tests (100% passing) + 5 frontend React Testing Library tests (100% passing).

---

## 3. Module 14 Completion Audit Checklist

### 2.1. Version Control & Git Strategy
- [x] Dedicated branch `module-14-notifications` branched cleanly from latest verified `develop`.
- [x] Modules 0–13 verified and preserved without regression.
- [x] Monorepo workspace configuration updated cleanly (`apps/api/services/notifications`).
- [x] Zero sensitive files committed (no `.env`, secrets, or credentials).

### 2.2. Notifications Microservice Architecture (`apps/api/services/notifications`)
- [x] Standalone Express microservice on port `4013` with ES modules, Zod validation, Pino logging, `/health`, `/ready`, and `/api/v1/notifications/docs/openapi.json`.
- [x] Sequelize persistence & migration (`migrations/20261115000002-create-notifications-tables.cjs`) creating 4 tables (`notifications`, `notification_preferences`, `outbox_events`, `processed_events`).
- [x] Role-based recipient resolution engine mapping domain events (invoices, payments, reconciliation, collections, etc.) to target tenant users.
- [x] User delivery preferences engine with category subscription toggles, priority filtering (`LOW`, `NORMAL`, `HIGH`, `URGENT`), and DND quiet hours suppression.
- [x] In-app notification management APIs: list with filters (`status`, `category`, `priority`), unread count, mark-as-read, mark-all-read, and archive.
- [x] Transactional Outbox pattern publishing CloudEvents v1.0 standard events to RabbitMQ topic exchange `vyapaar.events.topic`.
- [x] Inbound AMQP consumer handling domain events with idempotent message processing (`processed_events`).
- [x] API Gateway integration on Port 4000: proxy `/api/v1/notifications` -> port 4013, active services count updated to 13.
- [x] Web frontend (`apps/web/src/features/notifications/`): `NotificationBell`, `NotificationList`, `NotificationPreferencesModal`, `NotificationsPage`, router updates (`/notifications`), global header bell with dynamic unread badge, and badge update.
- [x] Fictional Indian names and Karnataka business entities used exclusively across demonstration, UI, and test fixtures (e.g. Kavya Hegde, Raghavendra Gowda, Nandini Shetty, Meghana Bhat, Sahana Murthy, Demo Cauvery Components, Demo Sahyadri Engineering).
- [x] Containerized via `Dockerfile` and configured in `docker-compose.yml` under `services` profile.
- [x] 16 backend Vitest tests (unit, security, consumer/outbox) + 5 frontend React Testing Library tests passing.

---

## 3. Module 13 Completion Audit Checklist

### 2.1. Version Control & Git Strategy
- [x] Dedicated branch `module-13-audit` branched cleanly from latest verified `develop`.
- [x] Modules 0–12 verified and preserved without regression.
- [x] Monorepo workspace configuration updated cleanly (`apps/api/services/audit`).
- [x] Zero sensitive files committed (no `.env`, secrets, or credentials).

### 2.2. Audit Microservice Architecture (`apps/api/services/audit`)
- [x] Standalone Express microservice on port `4012` with ES modules, Zod validation, Pino logging, `/health`, `/ready`, and `/api/v1/audit/docs/openapi.json`.
- [x] Sequelize persistence & migration (`migrations/20261115000001-create-audit-tables.cjs`) creating 4 tables (`audit_events`, `audit_integrity_checkpoints`, `outbox_events`, `processed_events`).
- [x] Append-only immutability invariant enforced at model and repository levels (any direct update or delete throws `IMMUTABILITY_VIOLATION`).
- [x] Cryptographic SHA-256 hash chaining linking each event to previous event hash per tenant stream with canonical JSON RFC-8785 serialization. Genesis event links to 64 zeroes.
- [x] Server-side recursive deep redaction masking passwords, authentication tokens, secret keys, API keys, payment card numbers, and Indian PAN cards.
- [x] Cryptographic verification engine (`IntegrityService.verifyTenantStream`) validating chain links, re-calculating hashes, and recording checkpoints (`audit_integrity_checkpoints`).
- [x] Self-audited compliance export engine (`ExportService.exportAuditEvents`) supporting CSV and JSON with automatic `audit.export` logging.
- [x] Transactional Outbox pattern publishing CloudEvents v1.0 standard events to RabbitMQ topic exchange `vyapaar.events.topic`.
- [x] Inbound AMQP consumer handling domain events across billing, payments, reconciliation, collections, communications, and security domains.
- [x] API Gateway integration on Port 4000: proxy `/api/v1/audit` -> port 4012, active services count updated to 12.
- [x] Web frontend (`apps/web/src/features/audit/`): `AuditDashboard`, `AuditLogTable`, `AuditDetailModal`, `IntegrityVerificationModal`, `AuditExportModal`, `AuditPage`, router updates (`/audit`), sidebar navigation, and header badge.
- [x] Fictional Indian names and Karnataka business entities used exclusively across demonstration, UI, and test fixtures (e.g. Kavya Hegde, Raghavendra Gowda, Nandini Shetty, Demo Cauvery Components, Demo Sahyadri Engineering).
- [x] Containerized via `Dockerfile` and configured in `docker-compose.yml` under `services` profile.
- [x] 22 backend Vitest tests (unit, security, outbox) + 6 frontend React Testing Library tests passing.

---

## 2. Module 12 Completion Audit Checklist

### 2.1. Version Control & Git Strategy
- [x] Dedicated branch `module-12-intelligence` branched cleanly from latest verified `develop`.
- [x] Modules 0–11 verified and preserved without regression.
- [x] Monorepo workspace configuration updated cleanly (`apps/api/services/intelligence`).
- [x] Zero sensitive files committed (no `.env`, secrets, or credentials).

### 2.2. Intelligence Microservice Architecture (`apps/api/services/intelligence`)
- [x] Standalone Express microservice on port `4011` with ES modules, Zod validation, Pino logging, `/health`, `/ready`, and `/api/v1/intelligence/docs/openapi.json`.
- [x] Sequelize persistence & migration (`migrations/20261114000002-create-intelligence-tables.cjs`) creating 9 tables (`customer_intelligence_profiles`, `invoice_risk_assessments`, `recovery_forecasts`, `intelligence_recommendations`, `copilot_conversations`, `copilot_messages`, `intelligence_feedback`, `outbox_events`, `processed_events`).
- [x] Explainable 6-factor deterministic risk scoring engine: Days overdue (0-25 pts), Customer payment track record (0-20 pts), Broken promises (0-20 pts), Financial exposure (0-15 pts), Active billing disputes (0-10 pts), Collection inactivity (0-10 pts) producing 0-100 scores and risk bands (`low`, `medium`, `high`, `critical`).
- [x] Customer behavioral profiling engine calculating average payment delay days, on-time payment rate, promise fulfillment rate, and dispute frequency rate from historical data.
- [x] Cash recovery forecasting engine computing 3-tier projections (Conservative 95% CI, Expected, Optimistic) across daily, weekly, and monthly horizons with strict currency isolation.
- [x] Invariant enforcement: Promises-to-pay are tracked independently and never booked as cash received.
- [x] What-If cash flow scenario simulator allowing operators to test collection velocity adjustments, payment delay shifts, and promise fulfillment without mutating ledger or invoice records.
- [x] Cash Recovery Copilot conversational engine answering natural language questions grounded strictly in authorized database records.
- [x] Prompt injection defense and mutation guard preventing state modification, invoice deletion, debt write-offs, or access control bypass via Copilot.
- [x] Actionable recommendations engine generating concrete operational advice with transparent rationales and auditable lifecycles (`pending`, `accepted`, `dismissed`, `deferred`).
- [x] Transactional Outbox pattern publishing CloudEvents v1.0 standard events to RabbitMQ topic exchange `vyapaar.events.topic`.
- [x] Inbound AMQP consumer handling `invoice.issued.v1`, `payment.allocated.v1`, `organization.suspended.v1`.
- [x] API Gateway integration on Port 4000: proxy `/api/v1/intelligence` -> port 4011, active services count updated to 11.
- [x] Web frontend (`apps/web/src/features/intelligence/`): `IntelligenceDashboard`, `CashRecoveryCopilot`, `InvoiceRiskTable`, `CashRecoveryForecastView`, `WhatIfSimulator`, `RecommendationsView`, `IntelligencePage`, router updates (`/intelligence`), header navigation, and badge.
- [x] Fictional Indian names and Karnataka business entities used exclusively across demonstration, UI, and test fixtures (e.g. Kavya Hegde, Raghavendra Gowda, Nandini Shetty, Demo Cauvery Components, Demo Namma Industrial Supplies, Demo Sahyadri Engineering).
- [x] Containerized via `Dockerfile` and configured in `docker-compose.yml` under `services` profile.
- [x] 19 backend Vitest tests (unit, security, outbox) + 6 frontend React Testing Library tests passing.

---

## 2. Module 11 Completion Audit Checklist

### 2.1. Version Control & Git Strategy
- [x] Dedicated branch `module-11-communications` branched cleanly from latest verified `develop`.
- [x] Modules 0–10 verified and preserved without regression.
- [x] Monorepo workspace configuration updated cleanly (`apps/api/services/communications`).
- [x] Zero sensitive files committed (no `.env`, secrets, or credentials).

### 2.2. Communications Microservice Architecture (`apps/api/services/communications`)
- [x] Standalone Express microservice on port `4010` with ES modules, Zod validation, Pino logging, `/health`, `/ready`, and `/api/v1/communications/docs/openapi.json`.
- [x] Sequelize persistence & migration (`migrations/20261114000001-create-communications-tables.cjs`) creating 8 tables (`communication_templates`, `communication_requests`, `communication_delivery_attempts`, `customer_communication_preferences`, `communication_activities`, `communication_sequences`, `outbox_events`, `processed_events`).
- [x] Concurrency-safe atomic reference generator `COM-YYYYMM-XXXXX` per organization tenant.
- [x] Multi-channel provider abstraction: Email (`MockEmailProvider`, `SmtpEmailProvider`), SMS (`MockSmsProvider`, `GupshupSmsProvider`), WhatsApp (`MockWhatsAppProvider`, `MetaWhatsAppProvider`).
- [x] Strict TRAI quiet hours compliance restricting commercial SMS/WhatsApp messages between 21:00 and 08:00 IST (`Asia/Kolkata`).
- [x] Native multilingual template engine supporting English, Kannada (`kn`), and Hindi (`hi`) with safe variable interpolation and INR currency formatting.
- [x] Customer consent and communication preferences management with opt-in/opt-out checking prior to message dispatch.
- [x] Webhook callback handler with HMAC-SHA256 signature verification.
- [x] Transactional Outbox pattern publishing CloudEvents v1.0 standard events to RabbitMQ topic exchange `vyapaar.events.topic`.
- [x] Inbound AMQP consumer handling `invoice.issued.v1`, `payment.allocated.v1`, `organization.suspended.v1`.
- [x] API Gateway integration on Port 4000: proxy `/api/v1/communications` -> port 4010, active services count updated to 10.
- [x] Web frontend (`apps/web/src/features/communications/`): `CommunicationsDashboard`, `MessageHistoryTable`, `SendMessageModal`, `TemplateManagementModal`, `CustomerPreferencesModal`, `CommunicationsPage`, router updates (`/communications`), header navigation, and badge.
- [x] Fictional Indian names and Karnataka business entities used exclusively across demonstration, UI, and test fixtures (e.g. Kavya Hegde, Raghavendra Gowda, Nandini Shetty, Demo Cauvery Components, Demo Namma Industrial Supplies).
- [x] Containerized via `Dockerfile` and configured in `docker-compose.yml` under `services` profile.
- [x] 24 backend Vitest tests (unit, security, concurrency, outbox) + 5 frontend React Testing Library tests passing.

---

## 2. Module 10 Completion Audit Checklist

### 2.1. Version Control & Git Strategy
- [x] Dedicated branch `module-10-collections` branched cleanly from latest verified `develop`.
- [x] Modules 0–9 verified and preserved without regression.
- [x] Monorepo workspace configuration updated cleanly (`apps/api/services/collections`).
- [x] Zero sensitive files committed (no `.env`, secrets, or credentials).

### 2.2. Collections Microservice Architecture (`apps/api/services/collections`)
- [x] Standalone Express microservice on port `4009` with ES modules, Zod validation, Pino logging, `/health`, `/ready`, and `/api/v1/collections/docs/openapi.json`.
- [x] Sequelize persistence & migration (`migrations/20261113000001-create-collections-tables.cjs`) creating 10 tables (`collection_cases`, `collection_tasks`, `collection_activities`, `collection_promises`, `collection_disputes`, `collection_rules`, `collection_rule_executions`, `collection_case_history`, `collection_sequences`, `outbox_events`, `processed_events`).
- [x] Concurrency-safe atomic reference generator `CAS-YYYYMM-XXXXX` per organization tenant.
- [x] Explainable prioritization engine with deterministic scoring (0–100) and transparent factor points (Days overdue: 0–25, Outstanding amount: 0–20, Broken promises: 0–20, Payment history: 0–15, Recency of activity: 0–10, Active disputes: 0–10) yielding priority bands (`critical`, `high`, `medium`, `low`).
- [x] Receivables aging analysis engine with 6 buckets (`not_yet_due`, `1_30`, `31_60`, `61_90`, `91_120`, `over_120`), strict currency segregation (no cross-currency summing), and exact decimal arithmetic.
- [x] Promise-to-pay lifecycle (`pending`, `fulfilled`, `partially_fulfilled`, `broken`, `cancelled`) evaluated strictly against authoritative payment allocations from Payments Service (Port 4007). Invariant: A promise is never a payment; never reduce invoice balances on promise creation.
- [x] Structured billing dispute workflow (`incorrect_amount`, `incorrect_tax`, `duplicate_invoice`, etc.) with resolution outcomes (`upheld`, `denied`, `partially_upheld`, `withdrawn`) without modifying invoices or reversing payments automatically.
- [x] Automated collection rules engine (overdue reminder tasks, broken promise escalations, dispute follow-up, settled case auto-resolution) with execution tracking.
- [x] Task and append-only activity tracking for debtor interactions.
- [x] Transactional Outbox pattern publishing CloudEvents v1.0 standard events to RabbitMQ topic exchange `vyapaar.events.topic`.
- [x] Inbound AMQP consumer handling `payment.allocated.v1`, `payment.created.v1`, `invoice.voided.v1`, `organization.suspended.v1`.
- [x] API Gateway integration on Port 4000: proxy `/api/v1/collections` -> port 4009, active services count updated to 9.
- [x] Web frontend (`apps/web/src/features/collections/`): `CollectionsDashboard`, `CreateCaseModal`, `CaseDetailModal`, `PromiseModal`, `DisputeModal`, `TaskModal`, `CollectionsPage`, router updates (`/collections`, `/collections/:id`), sidebar navigation, and header badge.
- [x] Containerized via `Dockerfile` and configured in `docker-compose.yml` under `services` profile.
- [x] 23 backend Vitest tests (unit, security, concurrency, outbox) + 5 frontend React Testing Library tests passing.

---

## 2. Module 9 Completion Audit Checklist

### 2.1. Version Control & Git Strategy
- [x] Dedicated branch `module-09-reconciliation` branched cleanly from latest verified `develop`.
- [x] Modules 0–8 verified and preserved without regression.
- [x] Monorepo workspace configuration updated cleanly (`apps/api/services/reconciliation`).
- [x] Zero sensitive files committed (no `.env`, secrets, or credentials).

### 2.2. Reconciliation Microservice Architecture (`apps/api/services/reconciliation`)
- [x] Standalone Express microservice on port `4008` with ES modules, Zod validation, Pino logging, `/health`, `/ready`, and `/api/v1/reconciliation/docs/openapi.json`.
- [x] Sequelize persistence & migration (`migrations/20261112000005-create-reconciliation-tables.cjs`) creating 10 tables (`bank_accounts`, `bank_statements`, `bank_transactions`, `reconciliation_sessions`, `reconciliation_matches`, `reconciliation_exceptions`, `reconciliation_activity`, `reconciliation_sequences`, `outbox_events`, `processed_events`).
- [x] Concurrency-safe atomic reference generator `REC-YYYYMM-XXXXX` per organization tenant.
- [x] Bank account configuration with masked identifiers (`••••1234`), currency, type, and status without exposing raw credentials.
- [x] Bank statement CSV parser with delimiter auto-detection, RFC-4180 parsing, multi-format date extraction, Indian and US number formatting, opening/closing balance validation, and SHA-256 duplicate file detection (`409 Conflict`).
- [x] Transaction normalization and deterministic SHA-256 row deduplication (`transaction_hash`).
- [x] Explainable 5-tier matching engine: Rule 1 (Exact reference, amount, currency - 100%), Rule 2 (External reference, amount, currency - 90-95%), Rule 3 (Amount + date window - 80-85%), Rule 4 (Payer consistency + amount - 75-80%), Rule 5 (Candidate suggestions for human review - <80%).
- [x] Mandatory invariants enforced: strict currency matching (zero cross-currency), no conflicting references, no cross-tenant matching.
- [x] Interactive manual matching workflow linking bank statement transactions with recorded payments from Payments Service (Port 4007).
- [x] Controlled match reversals restoring bank transactions to `unmatched` with audit reason capture.
- [x] Reconciliation exception registry for unmatched credits, unmatched debits, unmatched payments, amount discrepancies, and reversal discrepancies with assignees and audit resolution notes.
- [x] Session lifecycle (`draft` → `in_progress` → `completed` → `approved`) with strict separation of duties preventing creators or completers from approving their own sessions.
- [x] Transactional Outbox publishing CloudEvents v1.0 standard events to RabbitMQ topic exchange `vyapaar.events.topic`.
- [x] Inbound AMQP consumer handling `payment.reversed.v1` and `payment.allocation_reversed.v1` to automatically reverse linked matches and log discrepancy exceptions.
- [x] API Gateway proxy active at `/api/v1/reconciliation` (`activeServicesCount: 8`).
- [x] Full React Reconciliation UI (`apps/web/src/features/reconciliation/`): `ReconciliationDashboard`, `BankAccountModal`, `StatementUploadModal` (3-step wizard), `MatchingWorkspace` (split-view), `ExceptionModal`, and `ReconciliationPage`.
- [x] Containerized via `Dockerfile` and configured in `docker-compose.yml` under `services` profile.
- [x] 25 backend Vitest tests (unit, security, concurrency, outbox) + 5 frontend React Testing Library tests passing.

---

## 2. Module 8 Completion Audit Checklist

### 2.1. Version Control & Git Strategy
- [x] Dedicated branch `module-08-payments` branched cleanly from latest verified `develop`.
- [x] Modules 0–7 verified and preserved without regression.
- [x] Monorepo workspace configuration updated cleanly (`apps/api/services/payments`).

### 2.2. Payments Microservice Architecture (`apps/api/services/payments`)
- [x] Standalone Express microservice on port `4007` with ES modules, Zod validation, Pino logging, `/health`, `/ready`, and `/api/v1/payments/docs/openapi.json`.
- [x] Sequelize persistence & migration (`migrations/20261112000004-create-payments-tables.cjs`) creating 8 tables (`payments`, `payment_allocations`, `payment_reversals`, `payment_refunds`, `payment_activity`, `payment_reference_sequences`, `outbox_events`, `processed_events`).
- [x] Concurrency-safe atomic reference generator `PAY-XXXXXX` per organization tenant.
- [x] Idempotency protection with `Idempotency-Key` headers.
- [x] Multi-invoice allocations with partial settlement, unallocated balance tracking, and over-allocation guards.
- [x] Controlled reversals for individual allocations and entire payments without erasing audit history.
- [x] Controlled refunds bounded strictly by available unallocated funds.
- [x] Exact integer BigInt decimal arithmetic via `@vyapaar/shared/money` with ISO-4217 minor currency precision.
- [x] Transactional Outbox publishing CloudEvents v1.0 standard events to RabbitMQ topic exchange.
- [x] Invoices Service synchronization: consumer idempotently syncs invoice `paid_amount`, `balance_due`, and status on `payment.allocated.v1` and `payment.allocation_reversed.v1`.
- [x] API Gateway proxy active at `/api/v1/payments` (`activeServicesCount: 7`).
- [x] Full React Payments UI (`apps/web/src/features/payments/`): Dashboard, List, Record Payment, Allocate, Detail with audit timeline, and Receipt modal.
- [x] Containerized via `Dockerfile` and configured in `docker-compose.yml` under `services` profile.
- [x] 19 backend Vitest tests (unit, security, concurrency, outbox) + 6 frontend React Testing Library tests passing.

---

## 3. Module 6 Completion Audit Checklist

### 2.1. Version Control & Git Strategy
- [x] Dedicated branch `module-06-products` branched cleanly from latest verified `develop`.
- [x] Modules 0–5 verified and preserved without regression.
- [x] Monorepo workspace configuration updated cleanly (`apps/api/services/products`).

### 2.2. Products Microservice Architecture (`apps/api/services/products`)
- [x] Standalone Express microservice on port `4005` with ES modules, Zod validation, Pino logging, `/health`, and `/docs/openapi.json`.
- [x] Sequelize persistence & migration (`migrations/20261112000001-create-products-tables.cjs`) + system defaults seeder (13 UOMs, 7 GST slabs).
- [x] Containerized via `apps/api/services/products/Dockerfile` and added to `docker-compose.yml` under `services` profile.
- [x] 17 granular `products.*` permissions added to Access Control Service & system roles (`49` total catalog permissions).
- [x] Gateway proxy enabled at `/api/v1/products` (`activeServicesCount: 5`) and React Catalogue UI available at `/products`.

---

## 3. Module 5 Completion Audit Checklist

### 2.1. Version Control & Git Strategy
- [x] Dedicated branch `module-05-customers` branched cleanly from latest verified `develop`.
- [x] Modules 0, 1, 2, 3, and 4 verified and preserved without regression.
- [x] Monorepo workspace configuration updated cleanly (`apps/api/services/customers`).
- [x] Zero sensitive files committed (no `.env`, secrets, or credentials).

### 2.2. Customers Microservice Architecture (`apps/api/services/customers`)
- [x] Standalone Node.js microservice on port 4004 with Express, ES modules, Zod validation, Pino logging, and OpenAPI Swagger UI (`/api/v1/customers/docs`).
- [x] PostgreSQL persistence via Sequelize ORM and dedicated migration suite (`migrations/20261111000002-create-customers-tables.cjs`) creating 9 tables (`customers`, `customer_contacts`, `customer_addresses`, `customer_tags`, `customer_tag_assignments`, `customer_notes`, `customer_activity`, `customer_code_sequences`, `outbox_events`).
- [x] Containerized via `apps/api/services/customers/Dockerfile` and integrated into `docker-compose.yml` with dependency health checks and non-exposed internal port.

### 2.3. Customer Master Data, Invariants & Multi-Tenant Security
- [x] **Customer CRUD & Lifecycle**: Create, search/filter/sort/paginate, inspect, update (preserving code), soft-archive, restore.
- [x] **Concurrency-Safe Code Generation**: `customer_code_sequences` table + per-tenant serialization + row locking (`CUS-000001`). Manual code override restricted to elevated permissions.
- [x] **Contacts & Addresses**: Multiple contacts with transactional single active primary contact; multiple billing/shipping/international addresses with single default per address type.
- [x] **Tags, Credit Policy, Duplicate Detection, Notes & Timeline**: Organization-unique tags, `NUMERIC(18,2)` credit limit & status, explainable GSTIN/PAN/email/phone/name duplicate detection, append-only notes & activity timeline, idempotent `/bulk` preparation endpoint.
- [x] **Deny-by-Default RBAC & Isolation**: JWT verification + Module 4 Access Control authorization + RabbitMQ suspension consumer + strict `organization_id` isolation (request body tenant tampering rejected/ignored).
- [x] **Transactional Outbox**: CloudEvents v1.0 payloads persisted atomically in `outbox_events` and published to RabbitMQ `vyapaar.events.topic`.

### 2.4. API Gateway & Frontend Integration
- [x] API Gateway (`apps/api/gateway`): `SERVICE_REGISTRY.customers.enabled = true`, proxies `/api/v1/customers/*` to port 4004 (`activeServicesCount: 4`).
- [x] React Frontend (`apps/web`): `CustomersPage`, `CustomerDashboard`, `CustomerList`, `CreateCustomerModal`, `EditCustomerModal`, and `CustomerDetail` routed at `/customers` and `/customers/:id` with `<Can>` RBAC guards and zero fabricated balances.

### 2.5. Quality & Verification
- [x] Customers Service automated tests: **25 tests passing** (unit, security, concurrency, outbox).
- [x] Access Control Service automated tests: **30 tests passing**.
- [x] Organizations Service automated tests: **21 tests passing**.
- [x] Auth Service automated tests: **31 tests passing**.
- [x] API Gateway automated tests: **23 tests passing**.
- [x] Shared package automated tests: **12 tests passing**.
- [x] **Total monorepo automated test suite: 142 tests passing, 0 failures**.

---

## 3. Module 4 Completion Audit Checklist

### 2.1. Version Control & Git Strategy
- [x] Dedicated branch `module-04-access-control` branched cleanly from latest verified `develop`.
- [x] Modules 0, 1, 2, and 3 verified and preserved without regression.
- [x] Monorepo workspace configuration updated cleanly (`apps/api/services/access-control`).
- [x] Zero sensitive files committed (no `.env`, secrets, or credentials).

### 2.2. Access Control Architecture (`apps/api/services/access-control`)
- [x] Standalone microservice running on port 4003 with Express and native ES modules.
- [x] Zod-based configuration schema with fail-fast validation (`env.js`).
- [x] PostgreSQL persistence with Sequelize ORM and dedicated migration suite (`migrations/20261111000001-create-access-control-tables.cjs`).
- [x] Dual-dialect support: PostgreSQL in dev/production; SQLite in-memory for zero-dependency isolated unit testing.
- [x] Structured Pino HTTP logging with sensitive token redaction.
- [x] Interactive OpenAPI 3.0 Swagger UI documentation (`/api/v1/access-control/docs`) and raw JSON spec (`/api/v1/access-control/docs/openapi.json`).
- [x] Microservice health check endpoint (`GET /health`).

### 2.3. RBAC, Permission Engine & Invariant Safeguards
- [x] **Granular Permission Catalogue**: 32 distinct permissions covering Customers, Invoices, Payments, Reconciliation, Collections, Reports, Members, Roles, and Settings.
- [x] **System Role Templates**: 6 seeded, immutable role profiles (`business_owner`, `admin`, `finance_manager`, `accountant`, `collections_agent`, `viewer`).
- [x] **Custom Tenant Roles**: Create, update, replace permissions, and archive tenant-scoped custom roles with uniqueness validation.
- [x] **Immutability Protection**: System and protected roles cannot be modified, permission-replaced, or archived (`403 Forbidden`).
- [x] **Owner Invariant Protection**: The last remaining active `business_owner` in an organization can never be revoked (`403 Forbidden`).
- [x] **Privilege Escalation Prevention**: Non-owners/non-managers cannot assign the `business_owner` role (`403 Forbidden`).
- [x] **Authorization Engine**: Resolves effective permissions across multiple roles, provides `hasPermission`, `hasAnyPermission`, `hasAllPermissions`, and contextual resource ownership evaluation.
- [x] **Distributed & Fallback Caching**: Two-tier caching (`perms:{orgId}:{userId}`) with Redis and automatic in-memory map fallback, invalidated on role updates, revocations, and organization suspension.
- [x] **Transactional Outbox & Auditing**: Security audit trail and CloudEvents v1.0 emission via `outbox_events` table to RabbitMQ topic exchange `vyapaar.events.topic`.

### 2.4. API Gateway & Frontend Integration
- [x] API Gateway (`apps/api/gateway`): `SERVICE_REGISTRY.accessControl.enabled = true` on port 4003.
- [x] Gateway route proxying: forwards `/api/v1/access-control/*` to Access Control Microservice.
- [x] Gateway service directory (`GET /api/v1`): surfaces `activeServicesCount: 3` (`auth-service`, `organization-service`, `access-control-service`).
- [x] Frontend Integration (`apps/web`): Client-side permission constants, `useAuthorization` hook, and declarative `<Can>` authorization guard component.

### 2.5. Quality & Verification
- [x] Access Control Service automated tests: 30 tests passing (100% pass rate).
- [x] Organizations Service automated tests: 21 tests passing (100% pass rate).
- [x] Auth Service automated tests: 31 tests passing (100% pass rate).
- [x] API Gateway automated tests: 22 tests passing (100% pass rate).
- [x] Shared package automated tests: 12 tests passing (100% pass rate).
- [x] **Total monorepo automated test suite: 116 tests passing, 0 failures**.
- [x] Monorepo build: `npm run build` succeeds cleanly across all workspaces.

---

## 3. Module 3 Completion Audit Checklist

### 2.1. Version Control & Git Strategy
- [x] Branch `module-03-organizations` created from `develop`.
- [x] Modules 0, 1, and 2 verified and preserved without regression.
- [x] Monorepo workspace configuration updated cleanly (`apps/api/services/organizations`).
- [x] Zero sensitive files committed (no `.env`, secrets, or credentials).

### 2.2. Organizations Microservice Architecture (`apps/api/services/organizations`)
- [x] Standalone Node.js microservice running on port 4002 with Express and native ES modules.
- [x] Zod-based configuration schema with fail-fast validation (`env.js`).
- [x] PostgreSQL persistence with Sequelize ORM and dedicated migration suite (`migrations/20261108000001-create-organizations-tables.cjs`).
- [x] Dual-dialect support: PostgreSQL in dev/production; SQLite in-memory for zero-dependency isolated unit testing.
- [x] Structured Pino HTTP logging with sensitive token redaction.
- [x] Interactive OpenAPI 3.0 Swagger UI documentation (`/api/v1/organizations/docs`) and raw JSON spec (`/api/v1/organizations/docs/openapi.json`).
- [x] Microservice health check endpoint (`GET /health`).

### 2.3. Multi-Tenant Organization & Membership Engine
- [x] **Organization Registration (`POST /api/v1/organizations`)**:
  - Atomic transaction: Organization + Settings + Owner Membership + Outbox events.
  - Unique alphanumeric organization code validation (`^[a-z0-9-]+$`).
  - Creator assigned `owner` role with `active` status.
- [x] **Multi-Tenant Isolation (`GET /api/v1/organizations`)**:
  - Strict tenant boundary: users can only list and access organizations where they have active membership.
  - Non-members attempting access receive `403 Forbidden`.
- [x] **Organization Lifecycle**:
  - Organization update (`PATCH /:id`) restricted to Owners/Admins.
  - Organization suspension (`POST /:id/suspend`) restricted to Owners; immediately blocks non-owner tenant operations with `403 Forbidden`.
  - Organization reactivation (`POST /:id/reactivate`) allows Owner to restore operational status.
- [x] **Organization Settings**:
  - Per-tenant configuration (`default_currency`, `timezone`, `date_format`, `fiscal_year_start_month`, `default_language`, `notification_preferences`).
  - Editable only by Owners and Admins; viewable by all active members.
- [x] **Membership Management & RBAC**:
  - Tenant-scoped roles (`owner`, `admin`, `member`).
  - Role management and status updates with strict hierarchy checks.
  - **Critical Invariant Safeguard**: Prevents demoting, suspending, or removing the last remaining active owner of an organization (`403 Forbidden`).
- [x] **Cryptographic Invitation Workflow**:
  - High-entropy CSPRNG tokens with SHA-256 storage hashing.
  - Configurable expiration (default 7 days).
  - Duplicate invitation prevention (rejects duplicate pending invites with `409 Conflict`).
  - Strict security verification on acceptance: authenticated user's email MUST match the invitation's invited email (`403 Forbidden` on mismatch).
  - One-time token consumption: prevents token reuse with `409 Conflict`.
  - Invitation revocation by Owners/Admins.
- [x] **Transactional Outbox & Event-Driven Architecture**:
  - Persists CloudEvents v1.0 specifications to `outbox_events` table within database transactions.
  - Dispatches to RabbitMQ topic exchange `vyapaar.events.topic` with routing keys (`organization.created.v1`, `membership.created.v1`, `invitation.created.v1`, etc.).

### 2.4. API Gateway Integration (`apps/api/gateway`)
- [x] `SERVICE_REGISTRY.organizations.enabled = true` with default URL `http://localhost:4002`.
- [x] Gateway route proxying: forwards `/api/v1/organizations/*` and `/api/v1/invitations/*` to Organizations Microservice.
- [x] Gateway service directory (`GET /api/v1`) surfaces `activeServicesCount: 2` with `auth-service` and `organization-service`.
- [x] Header sanitization, correlation ID injection and propagation.

### 2.5. Quality & Verification
- [x] Organizations Service automated tests: 21 tests passing (100% pass rate).
- [x] Auth Service automated tests: 31 tests passing (100% pass rate).
- [x] API Gateway automated tests: 21 tests passing (100% pass rate).
- [x] Shared package automated tests: 12 tests passing (100% pass rate).
- [x] Total monorepo automated test suite: 85 tests passing, 0 failures.
- [x] Monorepo build: `npm run build` succeeds cleanly across all workspaces.
