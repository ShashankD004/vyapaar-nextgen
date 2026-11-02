# Distributed Event Catalog

## 1. Overview & CloudEvents Specification

Vyapaar NextGEN uses an asynchronous, decoupled event-driven architecture powered by RabbitMQ. All event payloads are encapsulated using the CloudEvents v1.0 standard provided by `@vyapaar/shared`.

> **Module 0 Scope Note:**
> In Module 0, the event envelope contract, envelope creation factory (`createEventEnvelope`), validation helper (`validateEventEnvelope`), and RabbitMQ broker container are verified. Specific domain publishers and subscribers will be attached during their corresponding service implementation modules.

---

## 2. Event Naming Conventions

Event types follow a strict reverse-DNS namespace hierarchy:
`org.vyapaar.<domain>.<entity>.<action>`

Examples:
- `org.vyapaar.order.sales-order.created`
- `org.vyapaar.invoice.tax-invoice.issued`
- `org.vyapaar.payment.transaction.captured`

---

## 3. Planned Event Matrix

| Event Type | Producer Service | Consumer Services | Purpose / Trigger |
| :--- | :--- | :--- | :--- |
| `org.vyapaar.auth.user.registered` | Auth Service | Notification, Organization | Welcomes user, establishes initial workspace membership |
| `org.vyapaar.catalog.product.updated` | Catalog Service | Search, Inventory | Updates search index, refreshes catalog cache |
| `org.vyapaar.inventory.stock.depleted`| Inventory Service | Order, Notification, Vendor | Alerts warehouse managers, triggers reorder suggestions |
| `org.vyapaar.order.sales-order.created`| Order Service | Inventory, Notification | Requests inventory reservations, confirms order to buyer |
| `org.vyapaar.order.sales-order.approved`| Order Service | Invoicing, Inventory | Authorizes invoice generation and warehouse packing |
| `org.vyapaar.invoice.tax-invoice.created`| Invoicing Service | Accounting, Document, Tax | Generates PDF, computes GST liability, creates ledger draft |
| `org.vyapaar.invoice.tax-invoice.issued` | Invoicing Service | Notification, Customer | Dispatches invoice PDF via WhatsApp / Email |
| `org.vyapaar.payment.transaction.captured`| Payment Service | Invoicing, Accounting | Marks invoice as paid, posts cash/bank journal entries |
| `org.vyapaar.payment.refund.initiated` | Payment Service | Accounting, Customer | Generates credit note, posts reversing ledger entries |
| `org.vyapaar.banking.statement.imported` | Banking Service | Accounting | Triggers auto-reconciliation engine against ledger |
| `org.vyapaar.payroll.run.finalized` | Payroll Service | Accounting, Banking | Prepares direct salary bank transfers, posts payroll expense |
| `org.vyapaar.audit.log.recorded` | Audit Service | Storage | Persists tamper-evident compliance audit record |

---

## 4. Contract Envelope Definition (TypeScript / JSDoc Reference)

```typescript
interface EventEnvelope<T = unknown> {
  id: string;               // UUID v4
  specversion: '1.0';       // Standard CloudEvents version
  type: string;             // Domain event identifier
  source: string;           // Producer URI path (e.g., '/services/invoicing')
  time: string;             // ISO 8601 UTC timestamp
  datacontenttype: 'application/json';
  correlationId: string;    // Distributed tracing UUID
  metadata: {
    schemaVersion: string;  // e.g., '1.0.0'
    tenantId?: string;      // Organization tenant ID
    userId?: string;        // Triggering user ID
  };
  data: T;                  // Typed business payload
}
```

