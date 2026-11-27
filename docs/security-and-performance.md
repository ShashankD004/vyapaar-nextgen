# Vyapaar NextGEN — Security, Performance & Resilience Audit (Phase 29)

## 1. Security Architecture & Findings

- **Edge & API Gateway (`apps/api/gateway`)**:
  - `helmet` security headers, strict CORS allowlist, `express-rate-limit` (`100 req / 60s` verified under load), `x-correlation-id` propagation, and `sanitizeForwardHeaders` stripping untrusted client headers (`x-organization-id`, `x-tenant-id`) at the edge.
- **Authentication & RBAC**:
  - `auth-service` (`4001`): bcrypt password hashing, JWT access tokens + rotating refresh tokens with reuse detection.
  - `access-control` (`4003`): 103 granular permissions, 7 system roles, deny-by-default authorization (`403 Forbidden` verified on unprivileged `customers.create` and `products.create` requests), last-owner protection, and Redis/memory permission cache.
- **Tenant Isolation**:
  - Every domain service scopes queries by `organization_id` and enforces organization membership.
- **Financial Integrity**:
  - `@vyapaar/shared/money` uses `BigInt` fixed-point decimal arithmetic (`DECIMAL(18, 2)` in MySQL 8.0.45) with ISO currency precision (`INR`=2, `JPY`=0, `KWD`=3).
  - Transactional Outbox (`outbox_events`) + idempotent consumer (`processed_events`) across financial services (`invoices`, `payments`, `credit-notes`, `reconciliation`, `collections`).
  - `forecasting` (`4019`) what-if simulations are read-only and never mutate actual financial ledgers.

## 2. Dependency Audit (`npm audit --omit=dev`)

- **12 vulnerabilities** identified (2 low, 4 moderate, 5 high, 1 critical):
  - `tar <=7.5.20` (Critical, transitive via `sqlite3` -> `node-gyp` -> `cacache`, used only in local/test SQLite mode).
  - `zod <4.6.6` (High, DoS on oversized constrained collections).
  - `react-router 6.0.0 - 7.17.0` (Moderate).
  - `uuid <11.1.1` (Moderate, transitive via `sequelize`).
  - `@tootallnate/once <2.0.1` (Low, transitive via `sqlite3`).
- *Mitigation*: Major-version breaking upgrades (`sequelize@3`, `zod@4`, `react-router-dom@7`) deferred to a dedicated dependency upgrade cycle; `sqlite3` is not used in MySQL production mode.

## 3. Local Load & Rate-Limit Verification

Executed against local API Gateway (`:4000`) + `auth` (`:4001`) + `organizations` (`:4002`):
- `Gateway /health` (`n=100, concurrency=10`): `avg=4.7ms`, `p95=10.9ms`, `rps=2041.4`, `err=2.0%`.
- Subsequent `Auth /login` (`n=30, concurrency=5`) and `Organizations GET /organizations` (`n=50, concurrency=10`) were throttled (`429`) by the Gateway rate limiter, confirming edge rate-limiting enforcement.
- *Limitation*: Local single-machine benchmarks do not represent production cloud capacity.
