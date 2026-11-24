# Module 16 — Products Service Hardening

## Overview
The Products Service (`apps/api/services/products/`, Port `4005`) has undergone comprehensive hardening to ensure enterprise-grade catalogue integrity, concurrency-safe SKU allocation, multi-level category hierarchy cycle prevention, physical inventory boundary management, price change audit history, and bulk import/export capabilities with duplicate resolution strategies.

## Architectural Boundaries & Key Capabilities

### 1. Product Data Model & Inventory Boundaries
- **Inventory Tracking**:
  - `track_inventory` (`BOOLEAN`, default `false`): Differentiates between physical inventory-tracked items and non-stock service or drop-shipped goods.
  - `reorder_level` (`INTEGER`, nullable): Minimum stock alert threshold before replenishment triggers.
  - Migration `20261116000001-harden-products-table.cjs` adds these columns and creates index `idx_products_org_track_inventory`.
- **Exact Decimal Precision**:
  - `selling_price` and `purchase_cost` are stored as `DECIMAL(18, 2)` to eliminate floating-point rounding inaccuracies.
  - Formatted deterministically via strict decimal parsing in `product.validator.js`.
- **Lifecycle & Soft Archival**:
  - `status: 'active' | 'archived'` with `archived_at` and `archived_by` timestamps.
  - Products are soft-archived to protect downstream financial records (historical invoices, payments, reconciliation).

### 2. Category Hierarchy & Cycle Prevention
- **Organization-Scoped Trees**:
  - Categories are strictly isolated by `organization_id`.
  - Child subcategories reference `parent_id` within the same organization.
- **Cycle Prevention Algorithm**:
  - Prevents direct self-parenting (`parentId === categoryId`).
  - Detects and rejects circular loops across arbitrary ancestor depths ($A \rightarrow B \rightarrow A$ or $A \rightarrow B \rightarrow C \rightarrow A$).
- **Deletion Safeguards**:
  - Rejects deletion if child subcategories exist (`ConflictError`).
  - Rejects deletion if active products are assigned to the category (`ConflictError`).

### 3. Bulk Import & Export Subsystem
- **Import Preview (`POST /api/v1/products/import/preview`)**:
  - Previews raw payload without executing database mutations.
  - Validates row-level formatting (required name, non-negative price, good/service type).
  - Detects intra-batch duplicate SKUs.
  - Detects collisions against existing database SKUs for the tenant.
  - Returns `{ totalRows, validCount, invalidCount, duplicateCount, rows }`.
- **Import Execution (`POST /api/v1/products/import`)**:
  - Configurable duplicate resolution strategies:
    - `reject_duplicates`: Aborts transaction if any duplicate SKU is detected.
    - `skip_existing`: Skips existing items and inserts only new records.
    - `update_existing`: Updates existing items, records price change history if prices differ, and inserts new records.
  - Emits versioned CloudEvent: `product.import.completed.v1` (`vyapaar.product.import.completed`).
- **Export (`GET /api/v1/products/export`)**:
  - Supports `format=csv` (RFC 4180 compliant with header row and proper quoting/escaping) and `format=json`.
  - Scoped strictly to caller's `organizationId`.
  - Gated by permission `products.export` with `products.read` fallback.
  - Redacts sensitive `purchase_cost` when caller lacks `products.cost.read` permission.
  - Emits versioned CloudEvent: `product.exported.v1` (`vyapaar.product.exported`).

### 4. Price History Tracking & Invoices Snapshot Protection
- **Immutable Historical Invoices**:
  - Invoices Service captures an immutable line-item snapshot at the moment an invoice is issued (`unit_price`, `tax_rate`, `product_snapshot`).
  - Catalog updates or price modifications in Products Service **never** alter issued invoices.
- **Price History Ledger (`product_price_history`)**:
  - Every price modification creates an immutable audit row capturing `previous_selling_price`, `new_selling_price`, `previous_purchase_cost`, `new_purchase_cost`, `change_reason`, `changed_by`, `changed_at`.
  - Emits `product.price_changed.v1` (`vyapaar.product.price_changed`).

### 5. Web Frontend Hardening (`apps/web/src/features/products/`)
- `ProductDashboard.jsx`: 5-metric dashboard showing Active Items, Goods vs Services, Tracked Inventory, Active Categories, and Archived Items.
- `ProductImportModal.jsx`: CSV upload and raw paste, Karnataka demo template loader (*Cauvery Precision Sensor*, *Sahyadri Hydraulic Pump*, *Malnad Arabica Beans*), validation preview table, duplicate strategy selector, and commit action.
- `ProductsPage.jsx`: Integrated "Import" and "Export CSV" toolbar actions.
- `ProductDetail.jsx`: Displays Inventory Tracking status, reorder level, and chronological Price History timeline.
- `CreateProductModal.jsx` & `EditProductModal.jsx`: Form controls for `trackInventory` toggle and `reorderLevel` input.

## Verification Summary
- **Backend Tests**: 18 passing Vitest tests in `apps/api/services/products/tests/` across CRUD, security, concurrency, inventory tracking, import preview, export, category cycle prevention, and invoice immutability.
- **Frontend Tests**: 5 passing RTL tests in `apps/web/src/features/products/__tests__/products-ui.test.jsx`.
