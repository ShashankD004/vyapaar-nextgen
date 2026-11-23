# Vyapaar NextGEN — Audit Microservice (Module 13)

## 1. Service Overview

The **Audit Microservice** provides an enterprise-grade, append-only, tamper-evident audit logging and compliance engine for Vyapaar NextGEN. It guarantees non-repudiation, strict multi-tenant isolation, cryptographic continuity, and automated data redaction.

### Key Capabilities:
- **Append-Only Immutability Invariant**: No update or delete operations are permitted at either API or ORM level.
- **Cryptographic Hash Chaining**: Every audit event computes a canonical SHA-256 hash mathematically linked to the previous event's hash within the tenant stream. Genesis events link to 64 zeroes.
- **Server-Side Recursive Redaction**: Automatic deep inspection and masking of sensitive credentials, authentication tokens, API keys, bank details, card numbers, and Indian PAN cards before storage.
- **Cryptographic Verification Engine**: Verifies stream continuity and detects any data tampering, sequence gaps, or broken chain links.
- **Self-Audited Compliance Export**: Export audit events to CSV or JSON while automatically recording an immutable `audit.export` security event.
- **Asynchronous Event Ingestion**: Consumes authoritative domain events across all microservices over RabbitMQ (`vyapaar.events.topic`).

---

## 2. Ports & Networking

| Component | Port / Route | Description |
| :--- | :--- | :--- |
| **Direct Service** | `http://localhost:4012` | Microservice root |
| **Health Liveness** | `GET /health` | Service liveness probe |
| **Health Readiness** | `GET /ready` | Database connection readiness probe |
| **Gateway Proxy** | `http://localhost:4000/api/v1/audit` | API Gateway unified ingress |
| **OpenAPI Spec** | `GET /api/v1/audit/docs/openapi.json` | OpenAPI 3.0 specification |

---

## 3. Database Schema (`vyapaar_audit`)

- `audit_events`:
  - `id` (UUID PK)
  - `organization_id` (UUID, indexed)
  - `sequence_number` (BIGINT, incremental per tenant)
  - `actor_id` (STRING)
  - `actor_type` (`user`, `system`, `api_key`, `service`, `external_actor`)
  - `actor_display_name` (STRING)
  - `action` (STRING, e.g. `invoice.issued.v1`, `payment.allocated.v1`, `audit.export`)
  - `category` (`billing`, `payments`, `reconciliation`, `collections`, `communications`, `intelligence`, `security`, `general`)
  - `resource_type` (STRING)
  - `resource_id` (STRING)
  - `service_name` (STRING)
  - `outcome` (`SUCCESS`, `FAILURE`, `DENIED`, `ERROR`)
  - `occurred_at` (TIMESTAMPTZ)
  - `recorded_at` (TIMESTAMPTZ)
  - `correlation_id` (STRING)
  - `metadata` (JSONB, redacted)
  - `integrity_hash` (STRING(64) SHA-256)
  - `previous_integrity_hash` (STRING(64) SHA-256)

- `audit_integrity_checkpoints`:
  - `id` (UUID PK)
  - `organization_id` (UUID)
  - `checkpoint_sequence` (INTEGER)
  - `stream_scope` (`tenant`)
  - `head_event_id` (UUID)
  - `head_hash` (STRING(64))
  - `event_count` (INTEGER)
  - `verified_at` (TIMESTAMPTZ)
  - `status` (`VALID`, `TAMPERED`, `BROKEN_CHAIN`)

- `outbox_events`: CloudEvents v1.0 transactional outbox.
- `processed_events`: AMQP consumer deduplication ledger.

---

## 4. RBAC Permissions

| Permission Key | Description | Roles Assigned |
| :--- | :--- | :--- |
| `audit.read` | View audit logs, event details, and compliance summaries | Business Owner, Admin, Finance Manager, Accountant, Viewer |
| `audit.export` | Export audit events and compliance records to CSV or JSON | Business Owner, Admin, Finance Manager |
| `audit.verify` | Perform cryptographic integrity verification on hash chains | Business Owner, Admin |

---

## 5. Testing

```bash
# Run audit backend test suite
npm test --workspace=@vyapaar/audit

# Run web frontend RTL tests
npm test --workspace=@vyapaar/web
```
