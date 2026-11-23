# Service Communication Architecture

## 1. Overview

In Vyapaar NextGEN, inter-service communication follows a hybrid architectural pattern:
1. **Synchronous Communication (Request / Response)**: Employed for client-to-gateway ingress, real-time read queries, authentication checks, and transactional calculations requiring immediate feedback.
2. **Asynchronous Communication (Event-Driven Messaging)**: Employed for state changes, side-effects, multi-service workflows (Saga pattern), ledger postings, document rendering, and notification dispatching.

---

## 2. API Gateway Communication & Routing Layer (Modules 1, 2 & 3)

### 2.1. Request Ingress & Sanitization
All client traffic terminates at the Express API Gateway (`http://localhost:4000`). Before any request is routed upstream to internal microservices, the gateway applies strict security and sanitization policies:
- **Header Sanitization**: Explicitly drops untrusted client-supplied headers such as `x-organization-id` or `x-tenant-id` to eliminate tenant spoofing risks.
- **Allowed Downstream Headers**: Only whitelisted headers (`authorization`, `content-type`, `accept`, `user-agent`, `x-correlation-id`) are forwarded.
- **Upstream Timeouts**: Internal service calls are bound to configurable timeouts via `AbortController` (e.g., 5s for auth, 5s for organizations, 10s for payments, 30s for imports).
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

### 2.3. Gateway to Organizations Service Integration (Module 3)
The Gateway routes multi-tenant management requests to the Organizations microservice:
- **Service Name**: `organization-service`
- **Internal Target URL**: `http://localhost:4002` (configurable via `ORG_SERVICE_URL`)
- **Route Prefixes**: `/api/v1/organizations`, `/api/v1/invitations`
- **Timeout**: `5000ms` (configurable via `ORG_TIMEOUT_MS`)
- **Downstream Mapping**:
  - `POST /api/v1/organizations` &rarr; `http://localhost:4002/api/v1/organizations`
  - `GET /api/v1/organizations` &rarr; `http://localhost:4002/api/v1/organizations`
  - `GET /api/v1/organizations/:id` &rarr; `http://localhost:4002/api/v1/organizations/:id`
  - `PATCH /api/v1/organizations/:id` &rarr; `http://localhost:4002/api/v1/organizations/:id`
  - `POST /api/v1/organizations/:id/suspend` &rarr; `http://localhost:4002/api/v1/organizations/:id/suspend`
  - `POST /api/v1/organizations/:id/reactivate` &rarr; `http://localhost:4002/api/v1/organizations/:id/reactivate`
  - `GET /api/v1/organizations/:id/settings` &rarr; `http://localhost:4002/api/v1/organizations/:id/settings`
  - `PATCH /api/v1/organizations/:id/settings` &rarr; `http://localhost:4002/api/v1/organizations/:id/settings`
  - `GET /api/v1/organizations/:id/members` &rarr; `http://localhost:4002/api/v1/organizations/:id/members`
  - `GET /api/v1/organizations/:id/members/me` &rarr; `http://localhost:4002/api/v1/organizations/:id/members/me`
  - `PATCH /api/v1/organizations/:id/members/:memberId/role` &rarr; `http://localhost:4002/api/v1/organizations/:id/members/:memberId/role`
  - `PATCH /api/v1/organizations/:id/members/:memberId/status` &rarr; `http://localhost:4002/api/v1/organizations/:id/members/:memberId/status`
  - `DELETE /api/v1/organizations/:id/members/:memberId` &rarr; `http://localhost:4002/api/v1/organizations/:id/members/:memberId`
  - `POST /api/v1/organizations/:id/invitations` &rarr; `http://localhost:4002/api/v1/organizations/:id/invitations`
  - `GET /api/v1/organizations/:id/invitations` &rarr; `http://localhost:4002/api/v1/organizations/:id/invitations`
  - `POST /api/v1/invitations/accept` &rarr; `http://localhost:4002/api/v1/invitations/accept`
  - `DELETE /api/v1/organizations/:id/invitations/:invitationId` &rarr; `http://localhost:4002/api/v1/organizations/:id/invitations/:invitationId`
  - `GET /api/v1/organizations/docs` &rarr; `http://localhost:4002/api/v1/organizations/docs`

### 2.4. Gateway to Access Control, Customers, Products, Invoices, Payments, Reconciliation & Collections Services Integration (Modules 4–10)
The Gateway routes RBAC, Customer, Product Catalogue, B2B Invoicing, Payment, Reconciliation, and Collections requests downstream:
- **Access Control Service**: `http://localhost:4003` (`ACCESS_CONTROL_SERVICE_URL`), Prefix `/api/v1/access-control`, Timeout `3000ms`
- **Customers Service**: `http://localhost:4004` (`CUSTOMERS_SERVICE_URL`), Prefix `/api/v1/customers`, Timeout `5000ms`
- **Products Service**: `http://localhost:4005` (`PRODUCTS_SERVICE_URL`), Prefix `/api/v1/products`, Timeout `5000ms`
- **Invoices Service**: `http://localhost:4006` (`INVOICE_SERVICE_URL`), Prefix `/api/v1/invoices`, Timeout `8000ms`
- **Payments Service**: `http://localhost:4007` (`PAYMENTS_SERVICE_URL`), Prefix `/api/v1/payments`, Timeout `8000ms`
- **Reconciliation Service**: `http://localhost:4008` (`RECONCILIATION_SERVICE_URL`), Prefix `/api/v1/reconciliation`, Timeout `10000ms`
- **Collections Service**: `http://localhost:4009` (`COLLECTIONS_SERVICE_URL`), Prefix `/api/v1/collections`, Timeout `10000ms`

### 2.5. Distributed Tracing (`x-correlation-id`)
- Every HTTP request entering through the API Gateway is tagged with a unique `x-correlation-id` header (preserving valid incoming UUIDs or generating a UUID v4).
- Downstream HTTP requests to Auth and Organizations microservices and asynchronous RabbitMQ event envelopes propagate this correlation ID, ensuring end-to-end distributed traceability across logs, metrics, and dead-letter queues.

---

## 3. Asynchronous Messaging Architecture (RabbitMQ)

### 3.1. Exchange Topology

The messaging infrastructure uses a central **Topic Exchange** to provide flexible routing across domain boundaries:

```text
Producer Service
  └──> (Publishes CloudEvent to Outbox & AMQP)
          │
          ▼
   [Exchange: vyapaar.events.topic]
          │
          ├── routing key: "organization.created.v1" ───> [Queue: audit.org-logger]
          ├── routing key: "membership.role_changed.v1" ─> [Queue: access.role-syncer]
          ├── routing key: "invitation.created.v1" ──────> [Queue: notification.invite-emailer]
          │
          └── routing key: "#.failed"                  ───> [Queue: vyapaar.dead-letter-queue]
```

- **Exchange Name**: `vyapaar.events.topic`
- **Exchange Type**: `topic`
- **Durable**: `true`
- **Routing Key Pattern**: `<entity>.<action>.v1` (e.g., `organization.created.v1`, `membership.created.v1`, `invitation.accepted.v1`)

### 3.2. Dead Letter Queue (DLQ) & Resilience Policy
- Every worker queue is bound with a Dead Letter Exchange (`vyapaar.dlx`).
- When message processing fails after 3 retry attempts with exponential backoff (1s, 5s, 25s), the message is automatically routed to `vyapaar.dead-letter-queue` for operator inspection and replay.

### 3.3. Event Envelope Structure (CloudEvents v1.0)
All asynchronous messages must conform to the standard event envelope implemented in `@vyapaar/shared`:

```json
{
  "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "specversion": "1.0",
  "type": "vyapaar.organization.created",
  "source": "/services/organizations-service",
  "time": "2026-11-08T10:00:00.000Z",
  "datacontenttype": "application/json",
  "correlationId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "metadata": {
    "schemaVersion": "1.0.0",
    "aggregateType": "organization",
    "aggregateId": "48135be3-fefc-4e46-bb1e-a50d2e87c041"
  },
  "data": {
    "id": "48135be3-fefc-4e46-bb1e-a50d2e87c041",
    "name": "Apex Global Logistics",
    "organization_code": "apex-global",
    "status": "active"
  }
}
```
