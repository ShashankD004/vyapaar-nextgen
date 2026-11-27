# Architecture: Credit Notes Integration & Financial Boundaries

## 1. Service Boundaries
- **Credit Notes Service (Port 4014)** owns `credit_notes`, `credit_note_lines`, `credit_note_tax_snapshots`, `credit_note_applications`, `credit_note_approval_configs`, `credit_note_number_sequences`, `credit_note_activities`, `outbox_events`, and `processed_events`.
- Never accesses Invoices or Payments databases directly.

## 2. Invoices Service Integration
- **Read**: Calls `GET /api/v1/invoices/:id` with caller `Authorization` and `x-organization-id` headers to verify invoice existence, organization ownership, eligible status, line snapshots, and live `balance_due`.
- **Write (Event-Driven)**: On `POST /:id/apply`, Credit Notes Service persists `CreditNoteApplication` and emits `vyapaar.credit_note.applied` (`credit_note.applied.v1`) via the Transactional Outbox. `apps/api/services/invoices/src/consumers/invoice.consumer.js` consumes this event idempotently via `processed_events` to update `credited_amount`, `balance_due`, and `status`.

## 3. Audit & Notifications Integration
- `audit.consumer.js` subscribes to `credit_note.#` and logs every lifecycle transition under category `billing`.
- `notifications.consumer.js` formats `credit_note.submitted.v1`, `credit_note.approved.v1`, `credit_note.issued.v1`, and `credit_note.applied.v1` alerts for authorized tenant recipients.
