# Database & Storage Design

## 1. Overview & Architectural Principles

Vyapaar NextGEN follows the **Database-per-Service** architectural pattern to ensure loose coupling, independent scalability, and strict bounded context encapsulation across microservices.

> **Current Implementation Status (Module 10):**
> - **Authentication Microservice (`auth-service`)**: PostgreSQL persistence implemented via Sequelize (`auth_users`, `auth_refresh_sessions`, `auth_password_reset_tokens`, `auth_email_verification_tokens`).
> - **Organizations Microservice (`organizations-service`)**: PostgreSQL persistence implemented via Sequelize (`organizations`, `organization_members`, `organization_invitations`, `organization_settings`, `outbox_events`).
> - **Access Control Microservice (`access-control-service`)**: PostgreSQL persistence implemented via Sequelize (`permissions`, `roles`, `role_permissions`, `user_role_assignments`, `outbox_events`).
> - **Customers Microservice (`customers-service`)**: PostgreSQL persistence implemented via Sequelize (`customers`, `customer_contacts`, `customer_addresses`, `customer_tags`, `customer_tag_assignments`, `customer_notes`, `customer_activity`, `customer_code_sequences`, `outbox_events`).
> - **Products Microservice (`products-service`)**: PostgreSQL persistence implemented via Sequelize (`products`, `product_categories`, `units_of_measurement`, `product_tax_categories`, `product_price_history`, `product_activity`, `product_sku_sequences`, `outbox_events`).
> - **Invoices Microservice (`invoice-service`)**: PostgreSQL persistence implemented via Sequelize (`invoices`, `invoice_lines`, `invoice_number_sequences`, `invoice_status_history`, `invoice_tax_snapshots`, `invoice_activity`, `outbox_events`, `processed_events`).
> - **Payments Microservice (`payments-service`)**: PostgreSQL persistence implemented via Sequelize (`payments`, `payment_allocations`, `payment_reversals`, `payment_refunds`, `payment_activity`, `payment_reference_sequences`, `outbox_events`, `processed_events`).
> - **Reconciliation Microservice (`reconciliation-service`)**: PostgreSQL persistence implemented via Sequelize (`bank_accounts`, `bank_statements`, `bank_transactions`, `reconciliation_sessions`, `reconciliation_matches`, `reconciliation_exceptions`, `reconciliation_activity`, `reconciliation_sequences`, `outbox_events`, `processed_events`).
> - **Collections Microservice (`collections-service`)**: PostgreSQL persistence implemented via Sequelize (`collection_cases`, `collection_tasks`, `collection_activities`, `collection_promises`, `collection_disputes`, `collection_rules`, `collection_rule_executions`, `collection_case_history`, `collection_sequences`, `outbox_events`, `processed_events`).
> - Dual-dialect capability: PostgreSQL for production and dev; SQLite in-memory for zero-dependency test automation across all services.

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

## 4. Implemented Database Schema: Organizations Microservice (`organizations_*`)

### 4.1. `organizations`
Primary tenant entity storing business profiles and legal metadata.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary Key |
| `name` | `VARCHAR(150)` | No | - | Organization display name |
| `legal_name` | `VARCHAR(200)` | Yes | `NULL` | Registered legal entity name |
| `organization_code` | `VARCHAR(50)` | No | - | Unique alphanumeric URL-safe code |
| `business_email` | `VARCHAR(255)` | Yes | `NULL` | Primary business email |
| `business_phone` | `VARCHAR(50)` | Yes | `NULL` | Primary business contact |
| `website` | `VARCHAR(255)` | Yes | `NULL` | Company website URL |
| `gstin` | `VARCHAR(15)` | Yes | `NULL` | Indian GSTIN identifier |
| `business_address` | `JSON` | Yes | `NULL` | Address block (street, city, state, postal code) |
| `country` | `VARCHAR(10)` | No | `'IN'` | Default ISO country code |
| `status` | `ENUM` | No | `'active'` | `'active'`, `'suspended'`, `'archived'` |
| `created_by` | `UUID` | No | - | Auth user ID of organization creator |
| `created_at` | `TIMESTAMPTZ` | No | `NOW()` | Audit creation time |
| `updated_at` | `TIMESTAMPTZ` | No | `NOW()` | Audit update time |

**Indexes**:
- `organizations_organization_code_unique`: `UNIQUE (organization_code)`
- `organizations_status_idx`: `(status)`

---

### 4.2. `organization_members`
Maps users to organizations with role assignments and membership statuses.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary Key |
| `organization_id` | `UUID` | No | - | FK &rarr; `organizations(id)` ON DELETE CASCADE |
| `user_id` | `UUID` | No | - | Logical reference to `auth_users.id` |
| `membership_status` | `ENUM` | No | `'active'` | `'active'`, `'invited'`, `'suspended'`, `'removed'` |
| `membership_role` | `ENUM` | No | `'member'` | `'owner'`, `'admin'`, `'member'` |
| `joined_at` | `TIMESTAMPTZ` | Yes | `NULL` | Member joining timestamp |
| `invited_at` | `TIMESTAMPTZ` | Yes | `NULL` | Invitation timestamp |
| `created_at` | `TIMESTAMPTZ` | No | `NOW()` | Audit creation time |
| `updated_at` | `TIMESTAMPTZ` | No | `NOW()` | Audit update time |

**Indexes**:
- `org_members_org_user_uq`: `UNIQUE (organization_id, user_id)`
- `org_members_user_idx`: `(user_id)`
- `org_members_status_idx`: `(organization_id, membership_status)`

---

### 4.3. `organization_invitations`
Stores active and historical membership invitations.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary Key |
| `organization_id` | `UUID` | No | - | FK &rarr; `organizations(id)` ON DELETE CASCADE |
| `invited_email` | `VARCHAR(255)` | No | - | Case-insensitive invited email |
| `invited_by` | `UUID` | No | - | Auth user ID of the inviter |
| `invitation_token_hash`| `VARCHAR(64)` | No | - | SHA-256 hash of raw invitation token (Unique) |
| `proposed_membership_role` | `ENUM` | No | `'member'` | `'owner'`, `'admin'`, `'member'` |
| `status` | `ENUM` | No | `'pending'` | `'pending'`, `'accepted'`, `'expired'`, `'revoked'` |
| `expires_at` | `TIMESTAMPTZ` | No | - | Invitation expiration timestamp (default 7 days) |
| `accepted_at` | `TIMESTAMPTZ` | Yes | `NULL` | Acceptance timestamp |
| `revoked_at` | `TIMESTAMPTZ` | Yes | `NULL` | Revocation timestamp |
| `created_at` | `TIMESTAMPTZ` | No | `NOW()` | Audit creation time |
| `updated_at` | `TIMESTAMPTZ` | No | `NOW()` | Audit update time |

**Indexes**:
- `org_invites_org_email_idx`: `(organization_id, invited_email)`
- `org_invites_token_hash_uq`: `UNIQUE (invitation_token_hash)`

---

### 4.4. `organization_settings`
Configures per-tenant operational preferences.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary Key |
| `organization_id` | `UUID` | No | - | FK &rarr; `organizations(id)` ON DELETE CASCADE (Unique) |
| `default_currency` | `VARCHAR(3)` | No | `'INR'` | ISO 4217 Currency Code |
| `timezone` | `VARCHAR(50)` | No | `'Asia/Kolkata'` | IANA Timezone Identifier |
| `date_format` | `VARCHAR(20)` | No | `'DD/MM/YYYY'` | Standard UI date formatting |
| `fiscal_year_start_month` | `INTEGER` | No | `4` | 1-12 (default 4 = April for India) |
| `default_language` | `VARCHAR(10)` | No | `'en'` | Default locale language code |
| `notification_preferences` | `JSON` | No | `{"email":true,"inApp":true}` | Notification delivery settings |
| `created_at` | `TIMESTAMPTZ` | No | `NOW()` | Audit creation time |
| `updated_at` | `TIMESTAMPTZ` | No | `NOW()` | Audit update time |

---

### 4.5. `outbox_events`
Implements the transactional outbox pattern to guarantee reliable event dispatch.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary Key |
| `event_type` | `VARCHAR(100)` | No | - | Fully qualified event name |
| `aggregate_type` | `VARCHAR(50)` | No | - | Name of aggregate (`organization`, `organization_member`, etc.) |
| `aggregate_id` | `UUID` | No | - | Aggregate ID |
| `payload` | `JSON` | No | - | CloudEvents v1.0 specification envelope |
| `status` | `ENUM` | No | `'pending'` | `'pending'`, `'published'`, `'failed'` |
| `retry_count` | `INTEGER` | No | `0` | Failed publish attempts |
| `error` | `TEXT` | Yes | `NULL` | Last error encountered |
| `published_at` | `TIMESTAMPTZ` | Yes | `NULL` | AMQP dispatch timestamp |
| `created_at` | `TIMESTAMPTZ` | No | `NOW()` | Audit creation time |
| `updated_at` | `TIMESTAMPTZ` | No | `NOW()` | Audit update time |

**Indexes**:
- `outbox_status_created_idx`: `(status, created_at)`

---

## 5. Implemented Database Schema: Access Control Microservice

### 5.1. `permissions`
Master immutable granular permission catalogue across business and governance domains.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary Key |
| `permission_key` | `VARCHAR(100)` | No | - | Unique system permission key (e.g., `invoices.create`) |
| `module` | `VARCHAR(50)` | No | - | Functional module (`invoices`, `payments`, etc.) |
| `action` | `VARCHAR(50)` | No | - | Granular operation (`read`, `create`, `issue`, etc.) |
| `description` | `VARCHAR(255)` | No | - | Human-readable explanation of granted capability |
| `resource_type` | `VARCHAR(50)` | No | - | Resource identifier (`invoice`, `customer`, etc.) |
| `is_system` | `BOOLEAN` | No | `true` | Immutable system permission flag |
| `created_at` | `TIMESTAMPTZ` | No | `NOW()` | Creation audit timestamp |
| `updated_at` | `TIMESTAMPTZ` | No | `NOW()` | Update audit timestamp |

### 5.2. `roles`
System role templates (`organization_id = NULL`) and tenant-scoped custom roles.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary Key |
| `organization_id` | `UUID` | Yes | `NULL` | Tenant ID (NULL for system roles) |
| `role_key` | `VARCHAR(100)` | No | - | Role key / slug |
| `display_name` | `VARCHAR(100)` | No | - | Human-readable role title |
| `description` | `VARCHAR(255)` | Yes | `NULL` | Role purpose and scope |
| `is_system` | `BOOLEAN` | No | `false` | System role indicator |
| `is_default` | `BOOLEAN` | No | `false` | Default role assignment flag |
| `is_protected` | `BOOLEAN` | No | `false` | Protected from modification/archival |
| `status` | `ENUM` | No | `'active'` | `'active'`, `'archived'` |
| `created_by` | `UUID` | Yes | `NULL` | Actor user ID |
| `created_at` | `TIMESTAMPTZ` | No | `NOW()` | Audit creation time |
| `updated_at` | `TIMESTAMPTZ` | No | `NOW()` | Audit update time |

### 5.3. `role_permissions`
Many-to-many junction mapping roles to assigned permissions.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary Key |
| `role_id` | `UUID` | No | - | Foreign Key -> `roles(id)` |
| `permission_id`| `UUID` | No | - | Foreign Key -> `permissions(id)` |
| `created_at` | `TIMESTAMPTZ` | No | `NOW()` | Mapping creation timestamp |

### 5.4. `user_role_assignments`
Tenant member role bindings with active/revoked lifecycle.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `UUID` | No | `gen_random_uuid()` | Primary Key |
| `organization_id`| `UUID` | No | - | Target organization UUID |
| `user_id` | `UUID` | No | - | Target user UUID |
| `role_id` | `UUID` | No | - | Foreign Key -> `roles(id)` |
| `assigned_by` | `UUID` | No | - | Actor user who performed assignment |
| `status` | `ENUM` | No | `'active'` | `'active'`, `'revoked'` |
| `revoked_by` | `UUID` | Yes | `NULL` | Actor user who revoked assignment |
| `revoked_at` | `TIMESTAMPTZ` | Yes | `NULL` | Revocation timestamp |
| `created_at` | `TIMESTAMPTZ` | No | `NOW()` | Audit creation time |
| `updated_at` | `TIMESTAMPTZ` | No | `NOW()` | Audit update time |

---

## 6. Implemented Database Schema: Customers Microservice (`apps/api/services/customers`)

1. **`customers`**: Multi-tenant customer master (`id`, `organization_id`, `customer_code`, `customer_name`, `customer_type`, `display_name`, `email`, `phone`, `alternate_phone`, `website`, `gstin`, `pan`, `industry`, `category`, `currency`, `credit_limit` `NUMERIC(18,2)`, `payment_terms_days`, `credit_status`, `credit_notes`, `status`, `notes`, `created_by`, `updated_by`, `archived_at`). Unique index `(organization_id, customer_code)`. **Zero fabricated financial balances.**
2. **`customer_contacts`**: Multiple contacts per customer with single active `is_primary` invariant.
3. **`customer_addresses`**: Multi-format billing, shipping, office, and other international addresses with single `is_default` per `(customer_id, address_type)`.
4. **`customer_tags`** & **`customer_tag_assignments`**: Organization-scoped unique tags and relational mappings.
5. **`customer_notes`**: Immutable historical notes with `created_by`.
6. **`customer_activity`**: Append-only chronological timeline (`activity_type`, `description`, `metadata` JSON, `correlation_id`).
7. **`customer_code_sequences`**: Concurrency-safe per-organization counter (`organization_id`, `prefix`, `next_val`).
8. **`outbox_events`**: Transactional outbox table storing CloudEvents v1.0 payloads prior to RabbitMQ dispatch.

---

## 7. Implemented Database Schema: Products Microservice (`apps/api/services/products`)

1. **`products`**: Multi-tenant product & service catalog master (`id`, `organization_id`, `sku`, `name`, `normalized_name`, `product_type` `'good' | 'service'`, `description`, `category_id`, `subcategory_id`, `unit_id`, `tax_category_id`, `hsn_sac_code`, `selling_price` `NUMERIC(18,2)`, `purchase_cost` `NUMERIC(18,2)` nullable, `currency`, `is_tax_inclusive`, `status`, `metadata` JSON, `archived_at`, `archived_by`, `created_by`, `updated_by`). Unique composite index `(organization_id, sku)`. **Zero fabricated sales or stock figures.**
2. **`product_categories`**: Tenant-scoped category & nested subcategory tree (`parent_id` self-FK, `slug`, uniqueness `(organization_id, slug)`).
3. **`units_of_measurement`**: 13 global system units (`organization_id IS NULL, is_system = true`) plus custom tenant units.
4. **`product_tax_categories`**: 7 seeded GST slabs (`GST_0`, `GST_5`, `GST_12`, `GST_18`, `GST_28`, `EXEMPT`, `ZERO_RATED`) plus custom tenant tax categories (`tax_rate` `DECIMAL(6,2)`).
5. **`product_price_history`**: Immutable chronological selling price & purchase cost change audit trail.
6. **`product_activity`**: Append-only catalog lifecycle timeline (`activity_type`, `title`, `description`, `metadata` JSON).
7. **`product_sku_sequences`**: Per-organization sequential counter generating `PRD-XXXXXX`.
8. **`outbox_events`**: CloudEvents v1.0 transactional outbox table.

---

## 8. Implemented Database Schema: Invoices Microservice (`apps/api/services/invoices`)

1. **`invoices`**: Tenant-scoped invoice headers (`invoice_number` assigned on issue, `draft_reference`, `customer_id`, `customer_snapshot` JSON, `supply_type`, `issue_date`, `due_date`, `subtotal`/`discount_total`/`taxable_amount`/`tax_total`/`round_off`/`grand_total`/`paid_amount`/`credited_amount`/`balance_due` `NUMERIC(18,2)`, `status`, `revised_from_invoice_id`, `void_reason`). Unique composite index `(organization_id, invoice_number)`.
2. **`invoice_lines`**: Line items with immutable product snapshots (`sku_snapshot`, `name_snapshot`, `hsn_sac_snapshot`, `unit_code_snapshot`, `quantity`/`unit_price` `NUMERIC(18,4)`, `product_snapshot` JSON).
3. **`invoice_number_sequences`**: Per-organization sequential counter generating `INV-000001`.
4. **`invoice_status_history`**: Audit log of status transitions.
5. **`invoice_tax_snapshots`**: Immutable CGST/SGST/IGST/zero-rated breakdown snapshots per invoice.
6. **`invoice_activity`**, **`outbox_events`**, & **`processed_events`**: Audit timeline, transactional CloudEvents outbox, and idempotent consumer deduplication store.

---

## 9. Implemented Database Schema: Payments Microservice (`apps/api/services/payments`)

1. **`payments`**: Multi-tenant payment master record (`id`, `organization_id`, `payment_reference` e.g. `PAY-000001`, `customer_id`, `customer_snapshot` JSON, `payment_date`, `payment_method` `'bank_transfer' | 'upi' | 'cheque' | 'cash' | 'card' | 'other'`, `amount` `DECIMAL(18,2)`, `currency`, `allocated_amount` `DECIMAL(18,2)`, `unallocated_amount` `DECIMAL(18,2)`, `refunded_amount` `DECIMAL(18,2)`, `status` `'recorded' | 'partially_allocated' | 'fully_allocated' | 'reversed' | 'refunded'`, `reference_number`, `bank_reference`, `notes`, `receipt_url`, `idempotency_key`, `created_by`, `updated_by`). Unique composite index `(organization_id, payment_reference)`. All monetary values use exact integer minor unit arithmetic.
2. **`payment_allocations`**: Immutable allocation records linking payments to issued invoices (`id`, `organization_id`, `payment_id`, `invoice_id`, `invoice_number_snapshot`, `allocated_amount` `DECIMAL(18,2)`, `currency`, `status` `'active' | 'reversed'`, `reversal_reason`, `reversed_at`, `reversed_by`, `allocated_by`).
3. **`payment_reversals`**: Complete audit trail of full payment cancellations (`id`, `organization_id`, `payment_id`, `reversal_amount` `DECIMAL(18,2)`, `currency`, `reversal_reason`, `reversed_by`, `created_at`).
4. **`payment_refunds`**: Audit trail of outbound refunds bounded strictly by available unallocated payment balance (`id`, `organization_id`, `payment_id`, `refund_reference`, `refund_amount` `DECIMAL(18,2)`, `currency`, `refund_method`, `refund_reason`, `reference_number`, `refunded_by`, `created_at`).
5. **`payment_activity`**: Append-only chronological audit log of payment events (`id`, `organization_id`, `payment_id`, `activity_type`, `title`, `description`, `actor_id`, `metadata` JSON, `correlation_id`, `created_at`).
6. **`payment_reference_sequences`**: Concurrency-safe per-organization sequential counter generating gap-free `PAY-000001` references (`id`, `organization_id`, `prefix`, `next_val`).
7. **`outbox_events`**: Transactional outbox table storing CloudEvents v1.0 standard events prior to AMQP dispatch to `vyapaar.events.topic`.
8. **`processed_events`**: Idempotent message deduplication table preventing duplicate processing of consumed domain events (`event_id`, `event_type`, `processed_at`).

---

## 10. Implemented Database Schema: Reconciliation Microservice (`apps/api/services/reconciliation`)

1. **`bank_accounts`**: Master bank account registry per organization (`id`, `organization_id`, `account_name`, `bank_name`, `account_identifier_masked` e.g. `••••1234`, `account_number_hash` SHA-256, `account_currency`, `account_type`, `account_status`, `current_balance` `DECIMAL(18,2)`, `notes`, `created_by`, `updated_by`). Unique composite index `(organization_id, account_number_hash)`. Never stores raw unmasked bank account numbers.
2. **`bank_statements`**: Ingested bank statements (`id`, `organization_id`, `bank_account_id`, `statement_reference` e.g. `STMT-YYYYMM-XXXXX`, `file_name`, `file_hash` SHA-256 for duplicate upload detection, `file_format`, `statement_start_date`, `statement_end_date`, `opening_balance`, `closing_balance`, `total_rows`, `imported_rows`, `duplicate_rows`, `invalid_rows`, `total_credit`, `total_debit`, `processing_status`, `reconciliation_status`, `column_mapping` JSON, `validation_errors` JSON, `imported_by`). Unique composite index `(organization_id, bank_account_id, file_hash)`.
3. **`bank_transactions`**: Normalized transactional ledger extracted from statements (`id`, `organization_id`, `statement_id`, `bank_account_id`, `transaction_date`, `value_date`, `description`, `transaction_reference`, `external_transaction_id`, `counterparty_name`, `transaction_type` `'credit' | 'debit'`, `amount` `DECIMAL(18,2)`, `credit_amount` `DECIMAL(18,2)`, `debit_amount` `DECIMAL(18,2)`, `balance_after` `DECIMAL(18,2)`, `currency`, `matching_status` `'unmatched' | 'matched' | 'partially_matched' | 'exception' | 'ignored'`, `transaction_hash` SHA-256, `raw_data` JSON). Unique composite index `(organization_id, transaction_hash)` ensuring zero duplicate transaction rows.
4. **`reconciliation_sessions`**: Auditable reconciliation review periods (`id`, `organization_id`, `bank_account_id`, `statement_id`, `session_reference` e.g. `REC-YYYYMM-XXXXX`, `period_start`, `period_end`, `total_bank_transactions`, `matched_transactions`, `unmatched_transactions`, `discrepancy_count`, `total_statement_credits`, `total_statement_debits`, `matched_amount`, `currency`, `reconciliation_status` `'draft' | 'in_progress' | 'completed' | 'approved' | 'rejected'`, `started_at`, `completed_at`, `completed_by`, `approved_at`, `approved_by`, `approval_notes`, `created_by`, `updated_by`). Unique composite index `(organization_id, session_reference)`. Enforces separation of duties (`approved_by != created_by && approved_by != completed_by`).
5. **`reconciliation_matches`**: Links between bank transactions and internal recorded payments (`id`, `organization_id`, `reconciliation_session_id`, `bank_transaction_id`, `payment_id`, `payment_reference_snapshot`, `match_type` `'auto' | 'manual'`, `matched_amount` `DECIMAL(18,2)`, `currency`, `confidence_score` `INTEGER (0-100)`, `rule_applied`, `match_reason`, `scoring_breakdown` JSON, `match_status` `'suggested' | 'confirmed' | 'approved' | 'rejected' | 'reversed' | 'requires_review'`, `matched_by`, `matched_at`, `approved_by`, `approved_at`, `reversal_reason`, `reversed_by`, `reversed_at`).
6. **`reconciliation_exceptions`**: Discrepancy registry (`id`, `organization_id`, `reconciliation_session_id`, `bank_transaction_id`, `payment_id`, `exception_type` `'unmatched_bank_credit' | 'unmatched_bank_debit' | 'unmatched_payment' | 'amount_mismatch' | 'reversal_discrepancy' | ...`, `severity` `'low' | 'medium' | 'high' | 'critical'`, `description`, `discrepancy_amount`, `currency`, `resolution_status` `'open' | 'in_progress' | 'resolved' | 'ignored'`, `resolution_notes`, `assigned_to`, `resolved_by`, `resolved_at`).
7. **`reconciliation_activity`**: Append-only chronological audit log of reconciliation lifecycle events (`id`, `organization_id`, `session_id`, `bank_transaction_id`, `match_id`, `exception_id`, `activity_type`, `title`, `description`, `actor_id`, `metadata` JSON, `correlation_id`, `created_at`).
8. **`reconciliation_sequences`**: Concurrency-safe per-organization sequential counter generating gap-free references (`id`, `organization_id`, `prefix`, `period`, `next_val`).
9. **`outbox_events`**: Transactional outbox table storing CloudEvents v1.0 standard events prior to AMQP dispatch to `vyapaar.events.topic`.
10. **`processed_events`**: Idempotent message deduplication table preventing duplicate processing of consumed domain events (`event_id`, `event_type`, `processed_at`).

---

## 11. Implemented Database Schema: Collections Microservice (`apps/api/services/collections`)

1. **`collection_cases`**: Debtor collection case master record (`id`, `organization_id`, `case_reference` e.g. `CAS-YYYYMM-XXXXX`, `customer_id`, `customer_snapshot` JSON, `case_status` `'open' | 'in_progress' | 'escalated' | 'promise_pending' | 'disputed' | 'resolved' | 'closed'`, `priority_band` `'low' | 'medium' | 'high' | 'critical'`, `priority_score` `INTEGER (0-100)`, `scoring_breakdown` JSON, `total_outstanding` `DECIMAL(18,2)`, `currency`, `oldest_overdue_days` `INTEGER`, `assigned_to`, `assigned_at`, `notes`, `created_by`, `updated_by`). Unique composite index `(organization_id, case_reference)`.
2. **`collection_tasks`**: Follow-up tasks for case officers (`id`, `organization_id`, `case_id`, `task_type` `'phone_call' | 'email_reminder' | 'dunning_letter' | 'settlement_negotiation' | 'legal_notice' | 'visit' | 'promise_check'`, `title`, `description`, `due_date`, `priority` `'low' | 'medium' | 'high' | 'urgent'`, `task_status` `'pending' | 'in_progress' | 'completed' | 'cancelled' | 'overdue'`, `assigned_to`, `completed_at`, `completed_by`, `completion_notes`, `metadata` JSON, `idempotency_key`).
3. **`collection_activities`**: Chronological append-only debtor communication timeline (`id`, `organization_id`, `case_id`, `activity_type` `'call_logged' | 'email_sent' | 'note_added' | 'promise_created' | 'promise_evaluated' | 'dispute_raised' | 'dispute_resolved' | 'status_changed' | 'payment_received'`, `title`, `description`, `actor_id`, `metadata` JSON, `correlation_id`, `created_at`).
4. **`collection_promises`**: Promise-to-pay commitments (`id`, `organization_id`, `case_id`, `invoice_id`, `promised_amount` `DECIMAL(18,2)`, `currency`, `promised_payment_date`, `payment_method`, `promise_status` `'pending' | 'fulfilled' | 'partially_fulfilled' | 'broken' | 'cancelled'`, `fulfilled_amount` `DECIMAL(18,2)`, `fulfilled_at`, `evaluation_notes`, `recorded_by`). Invariant: Never treated as received cash or balance reduction upon creation.
5. **`collection_disputes`**: Formal billing disputes raised by debtor (`id`, `organization_id`, `case_id`, `invoice_id`, `dispute_reason` `'incorrect_amount' | 'incorrect_tax' | 'duplicate_invoice' | 'goods_not_received' | 'damaged_goods' | 'pricing_discrepancy' | 'terms_dispute' | 'other'`, `disputed_amount` `DECIMAL(18,2)`, `currency`, `dispute_status` `'open' | 'investigating' | 'resolved' | 'withdrawn'`, `resolution_outcome` `'upheld' | 'denied' | 'partially_upheld' | 'withdrawn'`, `resolution_notes`, `supporting_documents` JSON, `raised_by`, `resolved_by`, `resolved_at`).
6. **`collection_rules`**: Automated dunning and escalation trigger definitions (`id`, `organization_id`, `rule_code`, `rule_name`, `rule_type` `'overdue_reminder' | 'broken_promise_escalation' | 'dispute_followup' | 'auto_case_creation' | 'task_generation'`, `trigger_condition` JSON, `action_payload` JSON, `is_active`, `created_by`).
7. **`collection_rule_executions`**: Execution audit log tracking automated rule triggers (`id`, `organization_id`, `rule_id`, `case_id`, `execution_status` `'success' | 'failed' | 'skipped'`, `result_summary` JSON, `idempotency_key`, `executed_at`).
8. **`collection_case_history`**: Audit log of case status and priority band transitions (`id`, `organization_id`, `case_id`, `from_status`, `to_status`, `from_priority`, `to_priority`, `reason`, `changed_by`, `created_at`).
9. **`collection_sequences`**: Concurrency-safe per-organization sequential counter generating gap-free `CAS-YYYYMM-XXXXX` references (`id`, `organization_id`, `prefix`, `period`, `next_val`).
10. **`outbox_events`** & **`processed_events`**: Transactional outbox pattern store and inbound idempotent event deduplication log.

---

## 12. Planned Schemas for Subsequent Modules

| Schema Name | Target Service | Key Tables Planned |
| :--- | :--- | :--- |
| `vendor_schema` | Vendor Service (Future) | `vendors`, `payment_terms`, `bank_accounts` |
| `inventory_schema` | Inventory Service (Future) | `warehouses`, `stock_ledger`, `batches`, `reservations` |
| `order_schema` | Order Service (Module 6) | `sales_orders`, `purchase_orders`, `order_items` |
| `invoice_schema` | Invoicing Service (Module 6) | `invoices`, `invoice_lines`, `credit_debit_notes`, `e_way_bills` |
| `payment_schema` | Payment Service (Module 7) | `transactions`, `settlements`, `refunds`, `payment_links` |
| `accounting_schema`| Accounting Service (Module 7) | `chart_of_accounts`, `journal_entries`, `ledger_lines` |
| `tax_schema` | Tax Service (Module 8) | `gst_rates`, `tax_rules`, `gstr_filings` |
