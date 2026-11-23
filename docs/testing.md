# Testing Strategy & Quality Assurance

## 1. Overview & Test Pyramid

Vyapaar NextGEN follows an automated testing strategy based on the standard testing pyramid:

```text
               / \
              /   \      E2E Tests (Playwright / Cypress) - Planned
             /     \
            /-------\    Integration Tests (Supertest, Ephemeral Upstream Mocks)
           /         \
          /-----------\  Unit & Security Tests (Vitest, SQLite In-Memory, Zod Contracts)
         /             \
        +---------------+
```

---

## 2. Test Execution in Module 10

### 2.1. Monorepo Scripts
- **Run all monorepo tests**: `npm run test` (executes across all workspaces).
- **Run Collections Service tests**: `npm run test --workspace=@vyapaar/collections` (Vitest).
- **Run Reconciliation Service tests**: `npm run test --workspace=@vyapaar/reconciliation` (Vitest).
- **Run Payments Service tests**: `npm run test --workspace=@vyapaar/payments` (Vitest).
- **Run Invoices Service tests**: `npm run test --workspace=@vyapaar/invoices` (Vitest).
- **Run Products Service tests**: `npm run test --workspace=@vyapaar/products` (Vitest).
- **Run Customers Service tests**: `npm run test --workspace=@vyapaar/customers` (Vitest).
- **Run Access Control Service tests**: `npm run test --workspace=@vyapaar/access-control` (Vitest).
- **Run Organizations Service tests**: `npm run test --workspace=@vyapaar/organizations` (Vitest).
- **Run Auth Service tests**: `npm run test --workspace=@vyapaar/auth` (Vitest).
- **Run Gateway tests**: `npm run test --workspace=@vyapaar/gateway` (`node --test`).
- **Run Shared package tests**: `npm run test --workspace=@vyapaar/shared` (`node --test`).
- **Run Web Frontend tests**: `npm run test --workspace=@vyapaar/web` (Vitest + RTL).
- **Run static linting**: `npm run lint` (ESLint 9 verification across all workspaces).
- **Run production build**: `npm run build` (Vite frontend build + Node syntax checks).

---

## 3. Test Suites Implemented

### 3.1. Access Control Microservice Tests (`apps/api/services/access-control/tests/access-control.test.js`)
The Access Control Service test suite features **30 automated tests**:
1. **Health & Permission Catalogue**:
   - `GET /health` returns operational metadata.
   - Unauthenticated access returns `401 Unauthorized`.
   - Missing organization context returns `400 Bad Request`.
   - Unauthorized access without `roles.read` returns `403 Forbidden`.
   - Authorized query returns all 32 granular permissions catalogue entries.
2. **Roles Management & Immutability Safeguards**:
   - Lists seeded system roles (`business_owner`, `admin`, `finance_manager`, `accountant`, `collections_agent`, `viewer`).
   - Retrieves role details with mapped permissions.
   - System role modification attempt returns `403 Forbidden` (`cannot be modified`).
   - System role permission replacement returns `403 Forbidden` (`cannot be modified`).
   - System role archival returns `403 Forbidden` (`cannot be archived`).
3. **Custom Role Lifecycle**:
   - Creates custom tenant role with valid permission subsets.
   - Rejects invalid or unknown permissions (`422 Unprocessable Entity`).
   - Rejects duplicate custom role names in the same organization (`409 Conflict`).
   - Updates custom role display name and description.
   - Replaces custom role permission mappings atomically within a transaction.
   - Archives custom role.
4. **Role Assignments & Invariant Safeguards**:
   - Assigns role to user in organization.
   - Rejects duplicate active role assignment with `409 Conflict`.
   - Revokes role assignment.
   - **Critical Invariant Safeguard**: Prevents revoking the last remaining active Business Owner in an organization (`403 Forbidden`).
   - **Privilege Escalation Safeguard**: Prevents non-owners/non-managers from assigning the `business_owner` role (`403 Forbidden`).
5. **Authorization Engine & Dynamic Evaluation**:
   - `getEffectivePermissions` merges permissions across multiple active roles.
   - `hasPermission`, `hasAnyPermission`, and `hasAllPermissions` evaluate accurately.
   - `authorizeResourceAccess` validates contextual access with resource owner bypass.
   - `GET /me/permissions` returns effective permissions and assigned roles for current user.
   - `POST /authorize` dynamically evaluates single and multiple permission requirements.
6. **Multi-Tenant Isolation**:
   - Custom role created in Tenant 1 cannot be seen, edited, or deleted in Tenant 2 (`404 Not Found`).
   - Permissions granted in Tenant 1 do not authorize access in Tenant 2.
7. **Caching & Invalidation**:
   - Subsequent checks hit memory/Redis cache.
   - Revoking role assignment immediately invalidates cache.

### 3.2. Organizations Microservice Tests (`apps/api/services/organizations/tests/organizations.test.js`)
The Organizations Service test suite features **21 automated multi-tenant, membership, and security tests**:
1. **System Health & Infrastructure**:
   - `GET /health` returns operational metadata.
   - Swagger OpenAPI spec served at `/api/v1/organizations/docs/openapi.json`.
2. **Organization Registration (`POST /api/v1/organizations`)**:
   - Creates organization with owner membership, default settings, and transactional outbox events.
   - Duplicate alphanumeric code rejection (`409 Conflict`).
   - Invalid code format rejection (`422 Unprocessable Entity`).
   - Unauthenticated access rejection (`401 Unauthorized`).
3. **Multi-Tenant Isolation & Listing (`GET /api/v1/organizations`)**:
   - User only retrieves organizations where they have active membership.
   - Cross-tenant access to organization details rejected with `403 Forbidden`.
4. **Organization Update, Suspension & Reactivation**:
   - Owner/Admin can update legal name and contact details.
   - Regular member update rejected with `403 Forbidden`.
   - Owner can suspend organization; subsequent operations for non-owners immediately blocked with `403 Forbidden`.
   - Owner can reactivate organization, restoring normal operations.
5. **Organization Settings Management**:
   - Active members can view operational settings.
   - Owner can update settings (currency, timezone, fiscal year); member update rejected with `403 Forbidden`.
6. **Membership Management & Owner Safeguards**:
   - Members listing and caller membership inquiry (`/members/me`).
   - Owner can promote member to admin.
   - **Critical Invariant Safeguard**: Prevents demoting the last remaining active owner (`403 Forbidden`).
   - **Critical Invariant Safeguard**: Prevents removing or suspending the last remaining active owner (`403 Forbidden`).
   - Allows demoting an owner if a second active owner exists.
   - Owner can remove regular member, recording `MEMBERSHIP_REMOVED` outbox event.
7. **Organization Invitation Lifecycle & Security**:
   - Complete invitation lifecycle: create -> duplicate check -> email simulation -> accept -> membership created.
   - Duplicate active pending invitation rejected (`409 Conflict`).
   - **Strict Identity Verification**: Accepting an invitation with a mismatched authenticated email is rejected (`403 Forbidden`).
   - Single-use token consumption (token reuse rejected with `409 Conflict`).
   - Owner can revoke invitation; revoked token cannot be accepted.

### 3.2. Authentication Microservice Tests (`apps/api/services/auth/tests/auth.test.js`)
The Auth Service test suite features **31 comprehensive automated security & workflow tests**:
- User registration, case-insensitive duplicate checks, password complexity.
- Email verification and activation.
- Login credential authentication and account status enforcement.
- RFC 7519 JWT validation and signature verification.
- Refresh token rotation and automatic reuse detection (entire token family revocation).
- Multi-device session revocation (`/logout`, `/logout-all`).
- Password reset workflow with CSPRNG tokens and active session termination.

### 3.3. API Gateway Integration Tests (`apps/api/gateway/tests/gateway.test.js` & `health.test.js`)
The Gateway test suite features **21 automated tests**:
- Liveness (`/health`) and Readiness (`/ready`) endpoints.
- Service Directory (`/api/v1`) with active service verification (`auth-service` and `organization-service`).
- Swagger UI HTML explorer and OpenAPI 3.0 raw specification rendering.
- Standard error envelope mapping (404 and malformed JSON 400).
- CORS origin allowlist and unauthorized origin rejection (`403 Forbidden`).
- Distributed correlation ID propagation (`x-correlation-id`).
- Rate limiting enforcement (`429 Too Many Requests`).
- Header sanitization (strips spoofable tenant headers).
- Service proxy integration:
  - Proxies POST requests to Auth Service.
  - Proxies GET requests to Organizations Service.
  - Upstream connection failures mapped to `503 Service Unavailable`.
  - Upstream request timeouts mapped to `504 Gateway Timeout`.

### 3.4. Shared Foundation Tests (`packages/shared/tests/shared.test.js`)
The Shared library test suite features **12 automated tests**:
- Operational error inheritance (`AppError`, `BadRequestError`, `GatewayTimeoutError`, `ServiceUnavailableError`).
- Standardized error response structure formatting and unexpected exception masking.
- Structured logger level thresholds and JSON entry formatting.
- CloudEvents v1.0 event envelope creation and validation.
- Common Zod validation primitives (UUID, Indian GSTIN, Indian PAN, Pagination).

### 3.5. Customers Microservice Tests (`apps/api/services/customers/tests/`)
The Customers Service test suite features **25 automated tests** organized across `unit/`, `security/`, and `integration/`:
- **V1–V6 (`unit/customers-crud.test.js` — 12 tests)**: Customer CRUD, auto-code generation, international customers without GSTIN, search/pagination/filtering/sorting, archive & restore, single active primary contact, multi-type default address, unique tags & filtering, `NUMERIC(18,2)` credit terms & negative value rejection, duplicate detection, notes, activity timeline, and dashboard stats.
- **V7 (`security/customers-security.test.js` — 7 tests)**: Unauthenticated (`401`), missing org context (`400`), deny-by-default authorization (`403`), Viewer/Collections write denial (`403`), manual code override restriction (`403`), suspended organization & suspended member enforcement (`403`), cross-tenant isolation across Org A & Org B (`404`), and request-body `organizationId` tampering protection.
- **V8–V9 (`integration/customers-concurrency-outbox.test.js` — 6 tests)**: Health & OpenAPI specs, 10x concurrent customer creation generating strictly unique `CUS-000001..000010` codes, concurrent primary contact switch invariant, CloudEvents v1.0 transactional outbox validation, idempotent bulk creation (`Idempotency-Key`) with partial row failure reporting, and full transaction rollback on child failure.

### 3.6. Products Microservice Tests (`apps/api/services/products/tests/`)
The Products Service test suite features **11 automated tests** organized across `unit/`, `security/`, and `integration/`:
- **U1–U6 (`unit/products-crud.test.js` — 6 tests)**: Goods & services creation with explicit/auto SKUs (`PRD-XXXXXX`), negative price rejection, nested category tree cycle & safe-delete guards, 13 seeded system UOMs + 7 GST slabs + custom org UOM/tax creation, immutable price history & activity recording, archive/restore lifecycle, duplicate check & real dashboard stats.
- **U7 (`security/products-security.test.js` — 3 tests)**: Cross-tenant isolation across Org A & Org B, cross-tenant category assignment block, `products.cost.read` redaction for viewers, separate `products.price.update` enforcement, JWT org anti-spoofing, and RabbitMQ suspension blocking.
- **U8–U9 (`integration/products-concurrency-outbox.test.js` — 2 tests)**: Parallel `Promise.all` SKU generation yielding 8 unique `PRD-000001..000008` SKUs, CloudEvents v1.0 outbox validation, idempotent bulk import deduplication, `/health`, and `/docs/openapi.json`.

### 3.7. Invoices Microservice & UI Tests (`apps/api/services/invoices/tests/` & `apps/web`)
The Invoices Service backend suite features **9 automated tests** across `unit/`, `security/`, and `integration/`, plus **3 frontend React Testing Library suites**:
- **`unit/invoices-lifecycle.test.js` (4 tests)**: Draft creation with exact fixed-point decimal math (line/header discounts, CGST/SGST & IGST breakdowns), multi-currency ISO precision (`JPY` 0 decimals, `KWD` 3 decimals), custom numbering formats (`/numbering-config`), `PUT` update, `/preview`, `/history`, `/summary`, `/search`, draft-only `DELETE` vs `409 Conflict` on issued invoices, `is_overdue === false` when paid past due date, PDF 1.4 rendering, and unpaid void vs partially-paid void block.
- **`security/invoices-security.test.js` (2 tests)**: Strict cross-tenant isolation across Org A & Org B, deny-by-default RBAC (`invoices.read`/`create`/`update`/`update_draft`/`issue`/`void`/`delete_draft`/`manage_numbering`), JWT org anti-spoofing, and RabbitMQ suspension enforcement.
- **`integration/invoices-concurrency-events.test.js` (3 tests)**: Parallel issuance generating 6 unique gap-free sequential numbers, live upstream Customer/Product HTTP snapshot verification + immutability after upstream mutation, rejection of archived/cross-tenant customer or product & `503` upstream failure handling, idempotent `payment.allocated.v1` consumption, `/health`, and `/docs/openapi.json`.
- **`apps/web/src/features/invoices/__tests__/invoices-ui.test.jsx` (3 tests)**: React Testing Library verification of invoice table rendering, overdue badge, loading/empty states, search/filters, draft line add/remove & error display, issue confirmation modal, preview modal, and `<Can>` permission gating.

### 3.8. Payments Microservice & UI Tests (`apps/api/services/payments/tests/` & `apps/web`)
The Payments Service backend suite features **19 automated tests** across `unit/`, `security/`, and `integration/`, plus **6 frontend React Testing Library tests**:
- **`unit/payments-crud.test.js` (9 tests)**: Payment recording with auto `PAY-XXXXXX` references, multi-currency decimal precision (`INR`/`USD`/`JPY`/`KWD`), `unallocated_amount` initialization, immediate multi-invoice allocation, partial settlement, unallocated balance updates, controlled allocation reversals (restores balances, marks allocation `reversed`, emits event), controlled full payment reversals (atomically reverses active allocations, marks payment `reversed`), controlled refunds bounded strictly by available unallocated balance, receipt generation, and real dashboard statistics calculation.
- **`security/payments-security.test.js` (6 tests)**: Deny unauthenticated access (`401`), deny missing organization context (`400`), deny-by-default RBAC without `payments.read` or `payments.record` (`403`), strict cross-tenant isolation (Tenant B cannot read, allocate, reverse, or refund Tenant A's payments &rarr; `404`), anti-spoofing header rejection, and suspended organization/member blocking.
- **`integration/payments-concurrency-outbox.test.js` (4 tests)**: Parallel payment creation generating 5 strictly unique gap-free sequential numbers (`PAY-000001..000005`), CloudEvents v1.0 transactional outbox validation with standard envelope structure, end-to-end synchronization between Payments and Invoices services (emitted `payment.allocated.v1` and `payment.allocation_reversed.v1` updating Invoices paid amount, balance due, and status), `/health`, and `/docs/openapi.json`.
- **`apps/web/src/features/payments/__tests__/payments-ui.test.jsx` (6 tests)**: React Testing Library verification of Payments table rendering, stats summary cards, empty states, search/filter controls, Record Payment modal validation & submission, Allocate Payment modal with open invoice selection, and View Receipt modal presentation.

### 3.9. Reconciliation Microservice & UI Tests (`apps/api/services/reconciliation/tests/` & `apps/web`)
The Reconciliation Service backend suite features **25 automated tests** across `unit/`, `security/`, and `integration/`, plus **5 frontend React Testing Library tests**:
- **`unit/reconciliation-crud.test.js` (14 tests)**: Bank account creation, listing, masking (`••••1234`), balance updates, CSV statement header inspection, statement processing with column mapping & transaction normalization, 5-tier explainable matching engine evaluation (Rule 1: 100% exact reference match, Rule 2: 90-95% external reference match, Rule 3: 80-85% date window match, Rule 4: 75-80% payer match, Rule 5: candidate suggestion), manual match creation, controlled match reversal with audit reason restoring transaction to unmatched, discrepancy exception logging, assignment, and resolution notes, session creation, completion, and approval with separation of duties enforcement, and dashboard KPI summary calculation.
- **`security/reconciliation-security.test.js` (6 tests)**: Deny unauthenticated access (`401`), deny missing organization context (`400`), deny-by-default RBAC without required permissions (`403`), strict cross-tenant isolation (Tenant B cannot read or access Tenant A's bank accounts &rarr; `404`), anti-spoofing header rejection (`403`), and suspended organization blocking (`403`).
- **`integration/reconciliation-concurrency-outbox.test.js` (5 tests)**: SHA-256 duplicate statement file rejection (`409 Conflict`), parallel session creation generating 5 strictly unique gap-free sequential numbers (`REC-YYYYMM-XXXXX`), CloudEvents v1.0 transactional outbox validation, inbound AMQP consumer compensation (reversing linked matches and logging discrepancy exceptions on `payment.reversed.v1`), `/health`, and `/docs/openapi.json`.
- **`apps/web/src/features/reconciliation/__tests__/reconciliation-ui.test.jsx` (5 tests)**: React Testing Library verification of Reconciliation dashboard rendering with KPI statistics and progress metrics, Bank Account modal validation & creation, Statement Upload 3-step import wizard navigation and column mapping inspection, Matching Workspace split-view rendering with candidate scoring and match confirmation, and Exception modal resolution notes submission.

### 3.10. Collections Microservice & UI Tests (`apps/api/services/collections/tests/` & `apps/web`)
The Collections Service backend suite features **23 automated tests** across `unit/`, `security/`, and `integration/`, plus **5 frontend React Testing Library tests**:
- **`unit/collections-crud.test.js` (15 tests)**: 6-factor explainable prioritization scoring engine calculation, deterministic priority band assignment (`critical`, `high`, `medium`, `low`), 6-bucket receivables aging analysis (`not_yet_due`, `1_30`, `31_60`, `61_90`, `91_120`, `over_120`) with strict currency isolation, promise-to-pay recording without invoice modification, promise status lifecycle, authoritative evaluation against payment allocations, billing dispute creation across 8 reasons, dispute resolution outcomes (`upheld`, `denied`, `partially_upheld`, `withdrawn`), follow-up task creation and completion, automated rules creation, evaluation, and execution tracking with idempotency keys, append-only debtor activity timeline, and portfolio dashboard KPI statistics calculation.
- **`security/collections-security.test.js` (5 tests)**: Deny unauthenticated access (`401`), deny missing organization context (`400`), deny-by-default RBAC without required permissions (`403`), strict cross-tenant isolation (Tenant B cannot view, modify, or evaluate Tenant A's collection cases, promises, or disputes &rarr; `404`), and anti-spoofing header rejection.
- **`integration/collections-concurrency-outbox.test.js` (3 tests)**: Parallel collection case creation generating strictly unique gap-free sequential numbers (`CAS-YYYYMM-XXXXX`), CloudEvents v1.0 transactional outbox validation with standard envelope structure, inbound AMQP event consumer handling `payment.allocated.v1` to automatically auto-resolve settled collection cases, `/health`, and `/docs/openapi.json`.
- **`apps/web/src/features/collections/__tests__/collections-ui.test.jsx` (5 tests)**: React Testing Library verification of Collections dashboard rendering with KPI statistics and aging breakdown, New Case modal validation & creation, Case 360 detail modal rendering with tabs for overview, tasks, promises, disputes, and history, Promise-to-Pay modal validation, and Dispute modal submission.

---

## 4. Test Results Summary

| Workspace | Test Suite File | Test Framework | Tests Passed | Tests Failed | Status |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **`apps/api/services/collections`** | `tests/{unit,security,integration}/*.test.js` | Vitest 2.1 | **23** | 0 | **PASSED** |
| `apps/api/services/reconciliation` | `tests/{unit,security,integration}/*.test.js` | Vitest 2.1 | **25** | 0 | **PASSED** |
| `apps/api/services/payments` | `tests/{unit,security,integration}/*.test.js` | Vitest 2.1 | **19** | 0 | **PASSED** |
| `apps/api/services/invoices` | `tests/{unit,security,integration}/*.test.js` | Vitest 2.1 | **9** | 0 | **PASSED** |
| **`apps/web`** | `src/features/**/__tests__/*.test.jsx` | Vitest + RTL | **19** | 0 | **PASSED** |
| `apps/api/services/products` | `tests/{unit,security,integration}/*.test.js` | Vitest 2.1 | **11** | 0 | **PASSED** |
| `apps/api/services/customers` | `tests/{unit,security,integration}/*.test.js` | Vitest 2.1 | **25** | 0 | **PASSED** |
| `apps/api/services/access-control` | `tests/access-control.test.js` | Vitest 2.1 | **30** | 0 | **PASSED** |
| `apps/api/services/organizations` | `tests/organizations.test.js` | Vitest 2.1 | **21** | 0 | **PASSED** |
| `apps/api/services/auth` | `tests/auth.test.js` | Vitest 2.1 | **31** | 0 | **PASSED** |
| `apps/api/gateway` | `tests/gateway.test.js` & `health.test.js` | Node test runner | **27** | 0 | **PASSED** |
| `packages/shared` | `tests/shared.test.js` | Node test runner | **13** | 0 | **PASSED** |
| `apps/web` | `vite build` | Vite 6 | **Pass** | 0 | **PASSED** |
| **Total Monorepo** | **Full Verification** | - | **253** | **0** | **100% PASS** |
