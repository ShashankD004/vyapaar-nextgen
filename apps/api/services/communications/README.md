# Vyapaar NextGEN — Communications Microservice (Module 11)

## Overview

The **Communications Microservice** (`@vyapaar/communications`) is an enterprise-grade multi-channel notification and messaging service designed for B2B financial operations in India. It handles dispatch, template rendering, provider abstraction, delivery tracking, customer consent management, and strict regulatory compliance.

- **Port**: `4010`
- **Internal Route Prefix**: `/api/v1/communications`
- **Supported Channels**: Email (SMTP/Mock), SMS (Gupshup/Mock), WhatsApp Business (Meta Cloud API/Mock)
- **Languages Supported**: English (`en`), Kannada (`kn` / ಕನ್ನಡ), Hindi (`hi` / हिन्दी)

---

## Key Capabilities

1. **Multi-Channel Dispatch Engine**:
   - Uniform dispatch interface across Email, SMS, and WhatsApp.
   - Provider abstraction via pluggable adapters (`EmailProvider`, `SmsProvider`, `WhatsAppProvider`).
   - Webhook callback ingestion with HMAC-SHA256 signature verification for real-time delivery receipt updates (`delivered`, `bounced`, `read`, `failed`).

2. **Regulatory & TRAI DND Compliance**:
   - Indian Telecom Regulatory Authority of India (TRAI) commercial messaging restriction enforcement: quiet hours strictly blocked between 21:00 and 08:00 IST (`Asia/Kolkata`).
   - Transactional messages (e.g. payment confirmations) permitted 24/7 with explicit header tagging.
   - Customer opt-in/opt-out consent tracking (`customer_communication_preferences`).

3. **Multilingual Template Engine**:
   - Safe `{{variableName}}` interpolation without `eval()` or unescaped HTML injection.
   - Seeded templates in English, Kannada, and Hindi for invoice notifications, payment receipts, collection reminders, and payment promises.

4. **Event-Driven Resilience & Transactional Outbox**:
   - Inbound event consumption from RabbitMQ (`invoice.issued.v1`, `payment.allocated.v1`, `organization.suspended.v1`).
   - Strictly idempotent event processing via `processed_events` table.
   - Guaranteed at-least-once domain event publication using the Transactional Outbox pattern (`outbox_events`) conforming to CloudEvents v1.0.

---

## Database Schema (8 Tables)

| Table | Description |
|---|---|
| `communication_templates` | Multilingual message templates with channel, language, and interpolation placeholders |
| `communication_requests` | Dispatched communications with sequence reference (`COM-YYYYMM-XXXXX`) and status |
| `communication_delivery_attempts` | Per-attempt provider response metadata, HTTP status codes, latency, and failure reasons |
| `customer_communication_preferences` | Customer-level channel opt-in/opt-out status, quiet hours rules, and language preference |
| `communication_activities` | Audit trail of dispatches, delivery callbacks, retries, and manual cancellations |
| `communication_sequences` | Atomic year-month sequence counter guaranteeing unique references under concurrency |
| `outbox_events` | Transactional outbox staging CloudEvents v1.0 domain events |
| `processed_events` | Idempotent consumer deduplication store |

---

## REST API Reference

All authenticated endpoints require a valid JWT `Authorization: Bearer <token>` and `X-Organization-Id: <uuid>`.

### Messages
- `POST /api/v1/communications/messages` — Dispatch a communication request (`communications.send`)
- `GET /api/v1/communications/messages` — List communication requests with filtering (`communications.read`)
- `GET /api/v1/communications/messages/:id` — Get request details and delivery attempt history (`communications.read`)
- `POST /api/v1/communications/messages/:id/cancel` — Cancel a queued/pending dispatch (`communications.manage`)

### Templates
- `GET /api/v1/communications/templates` — List available templates (`communications.templates.read`)
- `POST /api/v1/communications/templates` — Create custom template (`communications.templates.manage`)
- `PUT /api/v1/communications/templates/:id` — Update existing template (`communications.templates.manage`)

### Consent & Preferences
- `GET /api/v1/communications/preferences/:customerId` — Get customer preference and consent status (`communications.preferences.read`)
- `POST /api/v1/communications/preferences` — Update customer opt-in/opt-out consent (`communications.preferences.manage`)

### Webhooks & Dashboard
- `POST /api/v1/communications/webhooks/:provider` — Unauthenticated provider delivery status callback with HMAC signature verification
- `GET /api/v1/communications/dashboard` — Aggregated delivery metrics, channel breakdown, and recent activities (`communications.read`)
- `GET /health` & `GET /ready` — Liveness and readiness health probes

---

## Running & Testing

```bash
# Run unit, integration, and security tests
npm --prefix "apps/api/services/communications" test

# Run database migrations
npm run migrate:communications
```
