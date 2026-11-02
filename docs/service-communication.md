# Service Communication Architecture

## 1. Overview

In Vyapaar NextGEN, inter-service communication follows a hybrid architectural pattern:
1. **Synchronous Communication (Request / Response)**: Employed for client-to-gateway ingress, real-time read queries, authentication checks, and transactional calculations requiring immediate feedback.
2. **Asynchronous Communication (Event-Driven Messaging)**: Employed for state changes, side-effects, multi-service workflows (Saga pattern), ledger postings, document rendering, and notification dispatching.

> **Module 0 Scope Note:**
> In Module 0, the event contracts (`@vyapaar/shared`), API Gateway, and RabbitMQ message broker container are fully configured. Domain event producers and consumers will be implemented alongside their respective microservices in subsequent modules.

---

## 2. Asynchronous Messaging Architecture (RabbitMQ)

### 2.1. Exchange Topology

The messaging infrastructure uses a central **Topic Exchange** to provide flexible routing across domain boundaries:

```text
Producer Service
  └──> (Publishes CloudEvent)
          │
          ▼
   [Exchange: vyapaar.events.topic]
          │
          ├── routing key: "order.created" ───> [Queue: inventory.order-allocator]
          │                                ───> [Queue: notification.order-confirmation]
          │
          ├── routing key: "invoice.paid"  ───> [Queue: accounting.journal-poster]
          │                                ───> [Queue: customer.credit-refresher]
          │
          └── routing key: "#.failed"     ───> [Queue: vyapaar.dead-letter-queue]
```

- **Exchange Name**: `vyapaar.events.topic`
- **Exchange Type**: `topic`
- **Durable**: `true`
- **Routing Key Pattern**: `<domain>.<entity>.<action>` (e.g., `invoice.tax-invoice.issued`)

### 2.2. Dead Letter Queue (DLQ) & Resilience Policy
- Every worker queue is bound with a Dead Letter Exchange (`vyapaar.dlx`).
- When message processing fails after 3 retry attempts with exponential backoff (1s, 5s, 25s), the message is automatically routed to `vyapaar.dead-letter-queue` for operator inspection and replay.

### 2.3. Event Envelope Structure (CloudEvents v1.0)
All asynchronous messages must conform to the standard event envelope implemented in `@vyapaar/shared`:

```json
{
  "id": "e4b6c3d1-92a8-4c6e-b3f2-1d5e7c89a012",
  "specversion": "1.0",
  "type": "org.vyapaar.invoice.created",
  "source": "/services/invoice-service",
  "time": "2026-11-02T16:00:00.000Z",
  "datacontenttype": "application/json",
  "correlationId": "corr-8f43-41bb-92ac-7928d3ef04f2",
  "metadata": {
    "schemaVersion": "1.0.0",
    "tenantId": "org-9912",
    "userId": "usr-4412"
  },
  "data": {
    "invoiceId": "inv-2026-0042",
    "totalAmount": 14500.00,
    "gstAmount": 2610.00,
    "currency": "INR"
  }
}
```

---

## 3. Synchronous REST & Distributed Tracing

### 3.1. Correlation ID Propagation
Every HTTP request entering through the API Gateway is tagged with a unique `x-correlation-id` header:
- If provided by the client, it is preserved and validated.
- If omitted, the gateway generates a UUID v4.
- All downstream HTTP calls and asynchronous RabbitMQ event envelopes propagate this correlation ID, ensuring end-to-end distributed traceability across logs and metrics.

### 3.2. Error Contract
Synchronous errors returned by the gateway and all future microservices follow the structured format defined in `@vyapaar/shared`:

```json
{
  "success": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "Invalid GSTIN format",
    "statusCode": 400,
    "details": [
      {
        "path": "gstin",
        "message": "Invalid Indian GSTIN format"
      }
    ],
    "timestamp": "2026-11-02T16:00:00.000Z",
    "correlationId": "corr-8f43-41bb-92ac-7928d3ef04f2"
  }
}
```

