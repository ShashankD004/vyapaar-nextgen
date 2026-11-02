# Service Communication Architecture

## 1. Overview

In Vyapaar NextGEN, inter-service communication follows a hybrid architectural pattern:
1. **Synchronous Communication (Request / Response)**: Employed for client-to-gateway ingress, real-time read queries, authentication checks, and transactional calculations requiring immediate feedback.
2. **Asynchronous Communication (Event-Driven Messaging)**: Employed for state changes, side-effects, multi-service workflows (Saga pattern), ledger postings, document rendering, and notification dispatching.

---

## 2. API Gateway Communication & Routing Layer (Module 1)

### 2.1. Request Ingress & Sanitization
All client traffic terminates at the Express API Gateway. Before any request is routed upstream to internal microservices, the gateway applies strict security and sanitization policies:
- **Header Sanitization**: Explicitly drops untrusted client-supplied headers such as `x-organization-id` or `x-tenant-id` to eliminate tenant spoofing risks.
- **Allowed Downstream Headers**: Only whitelisted headers (`authorization`, `content-type`, `accept`, `x-correlation-id`) are forwarded.
- **Upstream Timeouts**: Internal service calls are bound to configurable timeouts via `AbortController` (e.g., 5s for catalog, 10s for payments, 30s for imports).
- **Circuit Protection**: When an upstream service is unresponsive or times out, the gateway returns a standardized `502 Bad Gateway` or `504 Gateway Timeout` without hanging client sockets.

### 2.2. Distributed Tracing (`x-correlation-id`)
- Every HTTP request entering through the API Gateway is tagged with a unique `x-correlation-id` header (preserving valid incoming UUIDs or generating a UUID v4).
- Downstream HTTP requests and asynchronous RabbitMQ event envelopes propagate this correlation ID, ensuring end-to-end distributed traceability across logs, metrics, and dead-letter queues.

---

## 3. Asynchronous Messaging Architecture (RabbitMQ)

### 3.1. Exchange Topology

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

### 3.2. Dead Letter Queue (DLQ) & Resilience Policy
- Every worker queue is bound with a Dead Letter Exchange (`vyapaar.dlx`).
- When message processing fails after 3 retry attempts with exponential backoff (1s, 5s, 25s), the message is automatically routed to `vyapaar.dead-letter-queue` for operator inspection and replay.

### 3.3. Event Envelope Structure (CloudEvents v1.0)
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
