# Service Communication Architecture

## 1. Overview

In Vyapaar NextGEN, inter-service communication follows a hybrid architectural pattern:
1. **Synchronous Communication (Request / Response)**: Employed for client-to-gateway ingress, real-time read queries, authentication checks, and transactional calculations requiring immediate feedback.
2. **Asynchronous Communication (Event-Driven Messaging)**: Employed for state changes, side-effects, multi-service workflows (Saga pattern), ledger postings, document rendering, and notification dispatching.

---

## 2. API Gateway Communication & Routing Layer (Modules 1 & 2)

### 2.1. Request Ingress & Sanitization
All client traffic terminates at the Express API Gateway (`http://localhost:4000`). Before any request is routed upstream to internal microservices, the gateway applies strict security and sanitization policies:
- **Header Sanitization**: Explicitly drops untrusted client-supplied headers such as `x-organization-id` or `x-tenant-id` to eliminate tenant spoofing risks.
- **Allowed Downstream Headers**: Only whitelisted headers (`authorization`, `content-type`, `accept`, `user-agent`, `x-correlation-id`) are forwarded.
- **Upstream Timeouts**: Internal service calls are bound to configurable timeouts via `AbortController` (e.g., 5s for auth, 5s for catalog, 10s for payments, 30s for imports).
- **Circuit Protection**: When an upstream service is unreachable or times out, the gateway returns a standardized `503 Service Unavailable` or `504 Gateway Timeout` without hanging client sockets.

### 2.2. Gateway to Auth Service Integration (Module 2)
The Gateway actively routes requests to the Authentication microservice:
- **Service Name**: `auth-service`
- **Internal Target URL**: `http://localhost:4001` (configurable via `AUTH_SERVICE_URL`)
- **Route Prefix**: `/api/v1/auth`
- **Timeout**: `5000ms` (configurable via `AUTH_TIMEOUT_MS`)
- **Downstream Mapping**:
  - `POST /api/v1/auth/register` &rarr; `http://localhost:4001/api/v1/auth/register`
  - `POST /api/v1/auth/verify-email` &rarr; `http://localhost:4001/api/v1/auth/verify-email`
  - `POST /api/v1/auth/login` &rarr; `http://localhost:4001/api/v1/auth/login`
  - `POST /api/v1/auth/refresh` &rarr; `http://localhost:4001/api/v1/auth/refresh`
  - `POST /api/v1/auth/logout` &rarr; `http://localhost:4001/api/v1/auth/logout`
  - `POST /api/v1/auth/logout-all` &rarr; `http://localhost:4001/api/v1/auth/logout-all`
  - `GET /api/v1/auth/me` &rarr; `http://localhost:4001/api/v1/auth/me`
  - `POST /api/v1/auth/forgot-password` &rarr; `http://localhost:4001/api/v1/auth/forgot-password`
  - `POST /api/v1/auth/reset-password` &rarr; `http://localhost:4001/api/v1/auth/reset-password`
  - `GET /api/v1/auth/docs` &rarr; `http://localhost:4001/api/v1/auth/docs`

### 2.3. Distributed Tracing (`x-correlation-id`)
- Every HTTP request entering through the API Gateway is tagged with a unique `x-correlation-id` header (preserving valid incoming UUIDs or generating a UUID v4).
- Downstream HTTP requests to Auth Service and asynchronous RabbitMQ event envelopes propagate this correlation ID, ensuring end-to-end distributed traceability across logs, metrics, and dead-letter queues.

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
- **Routing Key Pattern**: `<domain>.<entity>.<action>` (e.g., `auth.user.registered`, `invoice.tax-invoice.issued`)

### 3.2. Dead Letter Queue (DLQ) & Resilience Policy
- Every worker queue is bound with a Dead Letter Exchange (`vyapaar.dlx`).
- When message processing fails after 3 retry attempts with exponential backoff (1s, 5s, 25s), the message is automatically routed to `vyapaar.dead-letter-queue` for operator inspection and replay.

### 3.3. Event Envelope Structure (CloudEvents v1.0)
All asynchronous messages must conform to the standard event envelope implemented in `@vyapaar/shared`:

```json
{
  "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "specversion": "1.0",
  "type": "vyapaar.auth.user.registered",
  "source": "/services/auth",
  "time": "2026-11-03T10:00:00.000Z",
  "datacontenttype": "application/json",
  "correlationId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "metadata": {
    "schemaVersion": "1.0.0"
  },
  "data": {
    "userId": "123e4567-e89b-12d3-a456-426614174000",
    "email": "user@example.com"
  }
}
```
