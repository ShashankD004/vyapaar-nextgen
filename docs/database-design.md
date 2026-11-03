# Database & Storage Design

## 1. Overview & Architectural Principles

Vyapaar NextGEN follows the **Database-per-Service** architectural pattern to ensure loose coupling, independent scalability, and strict bounded context encapsulation across microservices.

> **Module 2 Status Note:**
> In Module 2, the **Authentication Microservice (`auth-service`)** relational persistence has been implemented using **Sequelize ORM** with automated migrations (`apps/api/services/auth/migrations/`).
> Four core tables (`auth_users`, `auth_refresh_sessions`, `auth_password_reset_tokens`, and `auth_email_verification_tokens`) have been designed, indexed, and verified.

---

## 2. Storage Tier Overview

```text
+---------------------------------------------------------------------------------+
|                                 Storage Tier                                    |
+------------------------------------+--------------------------------------------+
|        PostgreSQL 17 Engine        |                Redis 7 In-Memory            |
|       (ACID / Relational / RLS)    |          (Cache / Sessions / Fast Locks)   |
+------------------------------------+--------------------------------------------+
| • Host: 127.0.0.1:5433 -> 5432     | • Host: 127.0.0.1:6379                     |
| • Volume: vyapaar_postgres_data    | • Volume: vyapaar_redis_data               |
| • Health: pg_isready               | • Health: redis-cli ping                   |
+------------------------------------+--------------------------------------------+
```

---

## 3. Implemented Database Schema: Auth Microservice (`auth_*`)

### 3.1. `auth_users`
Stores user identity, credential hashes, and account lifecycle state.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary Key |
| `first_name` | `VARCHAR(100)` | No | - | User first name |
| `last_name` | `VARCHAR(100)` | No | - | User last name |
| `email` | `VARCHAR(255)` | No | - | Unique case-insensitive user email |
| `password_hash` | `VARCHAR(255)` | No | - | bcrypt hash (12 salt rounds) |
| `phone_number` | `VARCHAR(20)` | Yes | `NULL` | Optional phone number |
| `status` | `VARCHAR(20)` | No | `'pending_verification'` | Enum: `pending_verification`, `active`, `suspended`, `locked` |
| `is_email_verified` | `BOOLEAN` | No | `false` | Whether email is confirmed |
| `email_verified_at`| `TIMESTAMPTZ` | Yes | `NULL` | Verification timestamp |
| `last_login_at` | `TIMESTAMPTZ` | Yes | `NULL` | Most recent login timestamp |
| `created_at` | `TIMESTAMPTZ` | No | `NOW()` | Audit creation time |
| `updated_at` | `TIMESTAMPTZ` | No | `NOW()` | Audit update time |

**Indexes**:
- `auth_users_email_unique`: `UNIQUE (email)`
- `auth_users_status_idx`: `(status)`

---

### 3.2. `auth_refresh_sessions`
Tracks active device refresh tokens, rotation chains, and token family trees for reuse detection.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary Key |
| `user_id` | `UUID` | No | - | FK &rarr; `auth_users(id)` ON DELETE CASCADE |
| `token_hash` | `VARCHAR(64)` | No | - | SHA-256 hash of opaque refresh token (Unique) |
| `token_family_id` | `UUID` | No | - | Family ID for tracking rotated token lineage |
| `ip_address` | `VARCHAR(45)` | Yes | `NULL` | Client IP address |
| `user_agent` | `TEXT` | Yes | `NULL` | Client User-Agent string |
| `expires_at` | `TIMESTAMPTZ` | No | - | Refresh token TTL (7 days) |
| `revoked_at` | `TIMESTAMPTZ` | Yes | `NULL` | Revocation timestamp if consumed or revoked |
| `replaced_by_session_id` | `UUID` | Yes | `NULL` | Forward pointer to the successor session |
| `created_at` | `TIMESTAMPTZ` | No | `NOW()` | Session issuance time |
| `updated_at` | `TIMESTAMPTZ` | No | `NOW()` | Session update time |

**Indexes**:
- `auth_refresh_sessions_token_hash_unique`: `UNIQUE (token_hash)`
- `auth_refresh_sessions_family_idx`: `(token_family_id)`
- `auth_refresh_sessions_user_idx`: `(user_id)`

---

### 3.3. `auth_password_reset_tokens`
Stores single-use high-entropy tokens for password recovery.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary Key |
| `user_id` | `UUID` | No | - | FK &rarr; `auth_users(id)` ON DELETE CASCADE |
| `token_hash` | `VARCHAR(64)` | No | - | SHA-256 hash of raw reset token (Unique) |
| `expires_at` | `TIMESTAMPTZ` | No | - | Expiration timestamp (15 minutes) |
| `used_at` | `TIMESTAMPTZ` | Yes | `NULL` | Timestamp when consumed |
| `created_at` | `TIMESTAMPTZ` | No | `NOW()` | Token generation timestamp |

**Indexes**:
- `auth_password_reset_tokens_token_hash_unique`: `UNIQUE (token_hash)`
- `auth_password_reset_tokens_user_idx`: `(user_id)`

---

### 3.4. `auth_email_verification_tokens`
Stores single-use verification tokens for initial onboarding.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary Key |
| `user_id` | `UUID` | No | - | FK &rarr; `auth_users(id)` ON DELETE CASCADE |
| `token_hash` | `VARCHAR(64)` | No | - | SHA-256 hash of raw verification token (Unique) |
| `expires_at` | `TIMESTAMPTZ` | No | - | Expiration timestamp (24 hours) |
| `used_at` | `TIMESTAMPTZ` | Yes | `NULL` | Timestamp when consumed |
| `created_at` | `TIMESTAMPTZ` | No | `NOW()` | Token generation timestamp |

**Indexes**:
- `auth_email_verification_tokens_token_hash_unique`: `UNIQUE (token_hash)`
- `auth_email_verification_tokens_user_idx`: `(user_id)`

---

## 4. Planned Schemas for Subsequent Modules

| Schema Name | Target Service | Key Tables Planned |
| :--- | :--- | :--- |
| `org_schema` | Organization Service (Module 3) | `organizations`, `branches`, `memberships`, `roles` |
| `customer_schema` | Customer Service (Module 4) | `customers`, `contacts`, `credit_profiles`, `addresses` |
| `vendor_schema` | Vendor Service (Module 4) | `vendors`, `payment_terms`, `bank_accounts` |
| `catalog_schema` | Catalog Service (Module 5) | `products`, `variants`, `price_lists`, `hsn_codes` |
| `inventory_schema` | Inventory Service (Module 5) | `warehouses`, `stock_ledger`, `batches`, `reservations` |
| `order_schema` | Order Service (Module 6) | `sales_orders`, `purchase_orders`, `order_items` |
| `invoice_schema` | Invoicing Service (Module 6) | `invoices`, `invoice_lines`, `credit_debit_notes`, `e_way_bills` |
| `payment_schema` | Payment Service (Module 7) | `transactions`, `settlements`, `refunds`, `payment_links` |
| `accounting_schema`| Accounting Service (Module 7) | `chart_of_accounts`, `journal_entries`, `ledger_lines` |
| `tax_schema` | Tax Service (Module 8) | `gst_rates`, `tax_rules`, `gstr_filings` |
