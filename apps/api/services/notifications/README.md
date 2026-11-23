# Vyapaar NextGEN — Module 14: Notifications Microservice

## Overview
The **Notifications Microservice** is an enterprise-grade in-app alert, notification dispatch, and preference management service for **Vyapaar NextGEN**. It powers the operational notification center, dynamic unread badge indicators, role-based recipient resolution, and user delivery preference filtering across all financial and operational events.

- **Port**: `4013`
- **Gateway Route**: `/api/v1/notifications`
- **Database Tables**: `notifications`, `notification_preferences`, `outbox_events`, `processed_events`
- **Messaging**: RabbitMQ exchange `vyapaar.events.topic` via Transactional Outbox pattern and AMQP consumer.

---

## Architectural Principles & Distinction
- **Internal vs External Messaging**:
  - The **Communications Service (Module 11)** handles external customer/debtor communications (Email, SMS, WhatsApp) subject to TRAI regulations.
  - The **Notifications Service (Module 14)** handles internal multi-tenant platform user alerts, action requirements, in-app notification center items, and user delivery preferences.
- **Recipient Resolution Engine**:
  - Inbound domain events (e.g. `invoice.issued.v1`, `payment.allocated.v1`, `reconciliation.exception_created.v1`, `collection_promise.broken.v1`) are mapped to target recipient users based on role, case assignment, or explicit user targeting.
- **User Preference Suppression**:
  - Notifications are evaluated against user preferences before dispatch: category subscription, priority threshold (`LOW`, `NORMAL`, `HIGH`, `URGENT`), and DND quiet hours.
- **Transactional Outbox**:
  - State changes and dispatched notifications emit versioned CloudEvents v1.0 standard events (`notification.created.v1`, `notification.read.v1`) to the message broker atomically within the database transaction.

---

## API Endpoints

### 1. Notifications Management
| Method | Endpoint | Description | Permission |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/notifications` | List user's notifications (supports filter by `status`, `category`, `priority`, pagination) | `notifications.read` |
| `GET` | `/api/v1/notifications/unread-count` | Get total count of unread notifications | `notifications.read` |
| `PATCH` | `/api/v1/notifications/:id/read` | Mark a notification as read | `notifications.read` |
| `POST` | `/api/v1/notifications/mark-all-read` | Mark all unread notifications as read | `notifications.read` |
| `PATCH` | `/api/v1/notifications/:id/archive` | Archive a notification | `notifications.manage` |

### 2. User Preferences
| Method | Endpoint | Description | Permission |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/notifications/preferences` | Retrieve user notification preferences | `notifications.preferences.read` |
| `PUT` | `/api/v1/notifications/preferences` | Update channels, categories, min priority, quiet hours | `notifications.preferences.manage` |

### 3. System & Health
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Liveness probe |
| `GET` | `/ready` | Readiness probe (database, redis, rabbitmq) |
| `GET` | `/api/v1/notifications/docs/openapi.json` | OpenAPI 3.0 specification |

---

## Data Model & Schema
1. **`notifications`**:
   - `id`: UUID (Primary Key)
   - `organization_id`: UUID (Tenant isolation)
   - `recipient_id`: String (Target user ID)
   - `title`: String
   - `message`: Text
   - `category`: Enum (`billing`, `payments`, `reconciliation`, `collections`, `communications`, `intelligence`, `security`, `system`)
   - `priority`: Enum (`LOW`, `NORMAL`, `HIGH`, `URGENT`)
   - `status`: Enum (`UNREAD`, `READ`, `ARCHIVED`)
   - `action_url`: String (optional deep link)
   - `metadata`: JSONB
   - `read_at`: Timestamp (nullable)
   - `created_at`, `updated_at`: Timestamps

2. **`notification_preferences`**:
   - `id`: UUID (Primary Key)
   - `organization_id`: UUID
   - `user_id`: String
   - `channels`: JSONB (`{ in_app: true, email: false }`)
   - `categories`: JSONB (`{ billing: true, payments: true, ... }`)
   - `min_priority`: Enum (`LOW`, `NORMAL`, `HIGH`, `URGENT`)
   - `quiet_hours_enabled`: Boolean
   - `quiet_hours_start`: String (HH:MM)
   - `quiet_hours_end`: String (HH:MM)

3. **`outbox_events`**:
   - Transactional Outbox pattern for CloudEvents v1.0.

4. **`processed_events`**:
   - Idempotent deduplication table for inbound AMQP messages.

---

## Test Suite
- **Unit Tests**: Notifications CRUD, unread counting, archive, preference filtering, priority threshold suppression.
- **Security Tests**: Tenant isolation (`X-Organization-Id` enforcement), unauthorized cross-tenant blocking, RBAC permission checks, token validation.
- **Integration Tests**: Inbound AMQP consumer, domain event processing, recipient resolution, and outbox event creation.
