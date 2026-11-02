# Database & Storage Design

## 1. Overview & Architectural Principles

Vyapaar NextGEN follows the **Database-per-Service** architectural pattern to ensure loose coupling, independent scalability, and strict bounded context encapsulation across microservices.

> **Module 0 Scope Note:**
> In Module 0, the containerized PostgreSQL 16 and Redis 7 infrastructure is initialized with persistent volumes, access credentials, and automated health checks. **No business domain tables or database models are created in Module 0**, strictly maintaining the separation of infrastructure foundation from domain implementation.

---

## 2. Storage Tier Overview

```text
+---------------------------------------------------------------------------------+
|                                 Storage Tier                                    |
+------------------------------------+--------------------------------------------+
|        PostgreSQL 16 Engine        |                Redis 7 In-Memory            |
|       (ACID / Relational / RLS)    |          (Cache / Sessions / Fast Locks)   |
+------------------------------------+--------------------------------------------+
| • Host: 127.0.0.1:5432             | • Host: 127.0.0.1:6379                     |
| • Volume: vyapaar_postgres_data    | • Volume: vyapaar_redis_data               |
| • Health: pg_isready               | • Health: redis-cli ping                   |
+------------------------------------+--------------------------------------------+
```

---

## 3. Relational Schema Isolation Strategy (PostgreSQL 16)

For operational efficiency in development and modular isolation in production, services will utilize logical schema boundaries within the PostgreSQL instance:

| Schema Name | Target Service | Key Tables Planned for Future Modules |
| :--- | :--- | :--- |
| `auth_schema` | Auth Service | `users`, `credentials`, `refresh_tokens`, `mfa_factors` |
| `org_schema` | Organization Service | `organizations`, `branches`, `memberships`, `roles` |
| `customer_schema` | Customer Service | `customers`, `contacts`, `credit_profiles`, `addresses` |
| `vendor_schema` | Vendor Service | `vendors`, `payment_terms`, `bank_accounts` |
| `catalog_schema` | Catalog Service | `products`, `variants`, `price_lists`, `hsn_codes` |
| `inventory_schema` | Inventory Service | `warehouses`, `stock_ledger`, `batches`, `reservations` |
| `order_schema` | Order Service | `sales_orders`, `purchase_orders`, `order_items` |
| `invoice_schema` | Invoicing Service | `invoices`, `invoice_lines`, `credit_debit_notes`, `e_way_bills` |
| `payment_schema` | Payment Service | `transactions`, `settlements`, `refunds`, `payment_links` |
| `accounting_schema`| Accounting Service | `chart_of_accounts`, `journal_entries`, `ledger_lines` |
| `tax_schema` | Tax Service | `gst_rates`, `tax_rules`, `gstr_filings` |

---

## 4. Multi-Tenancy Architecture

Vyapaar NextGEN is built as a multi-tenant platform serving multiple enterprises:

1. **Tenant Identification**: Every request passing through the API Gateway validates the tenant identity (`tenant_id`), injected into the execution context.
2. **Row-Level Security (RLS)**: PostgreSQL Row-Level Security policies will ensure queries are automatically restricted by tenant ID:
   ```sql
   -- Example future policy template (Module 1+)
   CREATE POLICY tenant_isolation_policy ON target_table
     USING (tenant_id = current_setting('app.current_tenant_id')::uuid);
   ```
3. **Data Protection**: Tenant encryption keys (where applicable) and strict logical isolation ensure complete enterprise privacy.

---

## 5. In-Memory Caching & Distributed Coordination (Redis 7)

Redis 7 is configured with Append-Only File (`AOF`) persistence and password authentication:

- **Key Namespacing Pattern**: `vyapaar:<tenantId>:<service>:<entity>:<id>`
  - Example: `vyapaar:org-101:catalog:product:sku-9921`
- **Session & Token Caching**: Blacklisted JWT IDs (`jti`), active sessions, and refresh token validation.
- **Rate Limiting**: Sliding window token bucket counters enforced at the API Gateway level.
- **Distributed Locks**: Redlock algorithms for operations requiring mutual exclusion across service replicas (e.g., invoice number sequence allocation, inventory stock deduction).

