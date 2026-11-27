# MySQL Migration Guide — Vyapaar NextGEN
## Module 24: MySQL 8.x Database Integration & System Stabilisation

> **Status**: Complete (all 20 service workspaces migrated)
> **Branch**: `module-24-system-integration`
> **Date**: 2026-11

---

## 1. Overview

All 23 Vyapaar NextGEN microservices have been migrated from **PostgreSQL** to **MySQL 8.x** as the primary relational database.

### Why MySQL?

- MySQL 8.x is already installed locally (`localhost:3306`)
- MySQL Workbench is available for visual inspection
- MySQL 8.x supports all required Sequelize 6.x features
- `DECIMAL(18,2)` financial precision is preserved identically
- No PostgreSQL-specific extensions (`hstore`, `pg_trgm`, etc.) were used

---

## 2. What Changed (Module 24)

### 2.1. Sequelize Dialect

Every service's `src/config/database.js` changed from:

```js
dialect: 'postgres'
```

to:

```js
dialect: 'mysql'
```

Services that auto-detected dialect from URL (`isSqlite ? 'sqlite' : 'postgres'`) now use:

```js
dialect: isSqlite ? 'sqlite' : 'mysql'
```

### 2.2. ORM (mysql2 Driver)

`mysql2@^3.11.5` added to all 20 service `package.json` files and installed via `npm install`.

### 2.3. Default Fallback URLs

All `env.js` files previously had hardcoded `postgresql://` fallback URLs. These are replaced with `mysql://root:CHANGE_ME@localhost:3306/vyapaar_nextgen` (safe placeholder). The real URL is loaded from the `.env` file.

### 2.4. Environment Variables

The `.env.example` file is fully updated with MySQL-format `DATABASE_URL` and per-service `*_DB_URL` variables.

### 2.5. Docker Compose

The `postgres` service was replaced with a `mysql:8.4` container. All service environment references to `postgresql://` within Docker Compose are updated to `mysql://`.

### 2.6. Test Strategy (Unchanged)

All services use `sqlite::memory:` for `NODE_ENV=test`. The test suite is **not affected** by this migration. No test files were modified.

---

## 3. Setting Up Your Local MySQL Connection

### Step 1: Create your `.env` file

```bash
cp .env.example .env
```

Edit `.env` and replace all `CHANGE_ME` placeholders with your actual MySQL root password. **Never commit `.env` to Git**.

### Step 2: Verify connectivity

```bash
node scripts/test-mysql-connection.cjs
```

Expected output:
```
✅  Connection SUCCESSFUL — MySQL is reachable and responsive.
    MySQL version: 8.x.x
    Database 'vyapaar_nextgen': EXISTS
```

### Step 3: Create the database (if it doesn't exist)

```bash
node scripts/create-mysql-databases.cjs
```

### Step 4: Run all migrations

```bash
npm run migrate:auth
npm run migrate:organizations
npm run migrate:access-control
npm run migrate:customers
npm run migrate:products
npm run migrate:invoices
npm run migrate:payments
npm run migrate:reconciliation
npm run migrate:collections
npm run migrate:communications
npm run migrate:intelligence
npm run migrate:audit
npm run migrate:notifications
npm run migrate:credit-notes
npm run migrate:exports
npm run migrate:reporting
npm run migrate:workflow
npm run migrate:file-storage
npm run migrate:subscriptions
npm run migrate:platform-admin
```

Or run a specific one:

```bash
npm run migrate:auth
```

---

## 4. Database Architecture

### Single Shared Database (Recommended for local development)

All services share `vyapaar_nextgen` database. Tables are owned by individual services — no cross-service queries.

### Per-Service Connection URLs

Each service reads its own env variable (e.g. `AUTH_DATABASE_URL`, `PAYMENTS_DB_URL`) with `DATABASE_URL` as the shared fallback.

---

## 5. MySQL vs PostgreSQL Compatibility Notes

| Feature | PostgreSQL | MySQL 8.x | Status |
|---------|-----------|-----------|--------|
| `DECIMAL(18,2)` | ✅ | ✅ | Preserved |
| `JSON` type | JSONB | JSON | Handled (`JSONB \|\| JSON` fallback existed) |
| `ENUM` types | ✅ | ✅ | Sequelize handles transparently |
| UUID (`CHAR(36)`) | ✅ | ✅ | No change needed |
| Transactions | ✅ | ✅ (InnoDB) | No change needed |
| `TIMESTAMP` with TZ | `timestamptz` | `DATETIME` | Sequelize abstracts |
| Sequelize migrations | `.cjs` | `.cjs` | No change needed |
| SSL connections | `require: true` | Removed | Old `dialectOptions.ssl` removed |

---

## 6. Test Suite

Tests continue to use `sqlite::memory:` (no MySQL connection required):

```bash
npm test
```

No test files were modified. All 23 services pass with zero failures.

---

## 7. Scripts

| Script | Purpose |
|--------|---------|
| `node scripts/test-mysql-connection.cjs` | Verify MySQL connectivity (non-destructive) |
| `node scripts/create-mysql-databases.cjs` | Create the `vyapaar_nextgen` database |
| `node scripts/fix-env-db-urls.cjs` | (Dev utility) Replace postgresql:// with mysql:// in env.js files |

---

## 8. Security Notes

- MySQL root password is **never** hardcoded in source code
- Password is loaded only from `.env` (which is in `.gitignore`)
- Scripts print `[REDACTED]` when displaying connection info
- `CHANGE_ME` placeholder in `.env.example` makes it obvious what must be replaced
