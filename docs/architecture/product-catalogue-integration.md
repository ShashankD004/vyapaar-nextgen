# Architecture: Product Catalogue Integration & Lifecycle

## 1. System Context & Overview

The Products Microservice (`apps/api/services/products/`, Port `4005`) manages the enterprise product and service catalogue within **Vyapaar NextGEN**. It acts as the single source of truth for goods, services, units of measurement, GST/tax slabs, HSN/SAC classifications, and pricing history.

```
                    ┌───────────────────────────┐
                    │       API Gateway         │
                    │        (Port 4000)        │
                    └─────────────┬─────────────┘
                                  │
                  /api/v1/products│
                                  ▼
                    ┌───────────────────────────┐
                    │     Products Service      │
                    │        (Port 4005)        │
                    └──────┬─────────────┬──────┘
                           │             │
        Transactional Outbox             │ Direct DB / Snapshot
                           │             ▼
                           │       PostgreSQL / SQLite
                           │       - products
                           │       - product_categories
                           │       - product_price_history
                           ▼       - units_of_measurement
                     RabbitMQ      - product_tax_categories
               (vyapaar.events.topic)
                           │
       ┌───────────────────┴───────────────────┐
       ▼                                       ▼
  Audit Service                       Invoices Service
  (Module 13)                         (Module 7)
  [Logs immutable price audits]       [Receives product snapshots]
```

---

## 2. Immutable Invoices vs. Dynamic Catalogue Boundary

A core architectural invariant of Vyapaar NextGEN is the **immutability of historical accounting documents**:

1. **At Invoice Issuance Time**:
   - The Invoices Service captures an immutable line-item snapshot of the product at that exact moment in time:
     - `productId`
     - `sku`
     - `unit_price`
     - `tax_rate`
     - `name_snapshot`
     - `tax_amount`, `subtotal`, `total_amount`
2. **Subsequent Catalogue Changes**:
   - When a product's `selling_price` is updated, or when a product is soft-archived (`status: 'archived'`), the change is recorded in `product_price_history` and published via `product.price_changed.v1`.
   - The Products Service **never** mutates previously issued invoices.
   - Soft-archival ensures foreign keys and references in historical invoices remain valid and readable without dangling pointers.

---

## 3. Bulk Import & Duplicate Strategies

The bulk import workflow provides safe, non-destructive data onboarding:

```
[User Uploads CSV / JSON]
           │
           ▼
[POST /import/preview] ──(Validates syntax, checks intra-batch & DB duplicate SKUs)
           │
           ▼ (Returns row-level report, zero DB writes)
[User Reviews Preview & Selects Duplicate Strategy]
           │
           ├── Strategy: reject_duplicates ──> Aborts if ANY duplicate SKU found
           ├── Strategy: skip_existing     ──> Bypasses existing SKUs; imports only new
           └── Strategy: update_existing   ──> Updates existing items + records price audit
           │
           ▼
[POST /import] ──(Executes transaction, publishes product.import.completed.v1)
```

---

## 4. Category Hierarchy & Loop Detection

Categories support arbitrary parent-child nesting (`parent_id`). To preserve directed acyclic graph (DAG) topology:
- Self-parenting ($A \rightarrow A$) is rejected immediately.
- Ancestor traversal verifies that no category is assigned a descendant as its parent ($A \rightarrow B \rightarrow A$), throwing `400 Bad Request` with `Circular category hierarchy detected`.
- Deletion is prevented when child subcategories or assigned products exist.

---

## 5. Security & RBAC Matrix

| Permission | Role Access | Purpose |
| :--- | :--- | :--- |
| `products.read` | Viewer, Accountant, Agent, Finance, Admin, Owner | Search and browse catalogue |
| `products.create` | Finance Manager, Admin, Business Owner | Create items and execute bulk imports |
| `products.update` | Finance Manager, Admin, Business Owner | Update general metadata |
| `products.price.update` | Finance Manager, Admin, Business Owner | Change catalogue selling price |
| `products.cost.read` | Finance Manager, Admin, Business Owner | View internal purchase cost |
| `products.cost.update` | Finance Manager, Admin, Business Owner | Modify internal purchase cost |
| `products.archive` | Admin, Business Owner | Soft-archive catalogue items |
| `products.restore` | Admin, Business Owner | Restore archived items |
| `products.export` | Finance Manager, Admin, Business Owner | Export catalogue as CSV / JSON |
