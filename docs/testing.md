# Testing Strategy & Quality Assurance

## 1. Overview & Test Pyramid

Vyapaar NextGEN follows an automated testing strategy based on the standard testing pyramid:

```text
               / \
              /   \      E2E Tests (Playwright / Cypress) - Planned
             /     \
            /-------\    Integration Tests (Supertest, Testcontainers)
           /         \
          /-----------\  Unit & Contract Tests (Node:test, Zod Contracts)
         /             \
        +---------------+
```

> **Module 0 Scope Note:**
> In Module 0, foundational unit tests for `@vyapaar/shared` and integration test suites for `apps/api/gateway` endpoints are implemented. Frontend build checks and static linting are also integrated into monorepo workflows.

---

## 2. Test Execution in Module 0

### 2.1. Monorepo Scripts
- **Run all tests**: `npm run test` (executes tests across all configured workspaces).
- **Run static linting**: `npm run lint` (ESLint 9 verification).
- **Run production build**: `npm run build` (builds frontend with Vite and validates syntax across Node workspaces).

### 2.2. Test Suites Implemented

#### `@vyapaar/shared` Unit Tests (`packages/shared/tests/shared.test.js`)
- `AppError` and custom subclass creation (status codes, operational flags, timestamp).
- `formatErrorResponse` structure and correlation ID attachment.
- Internal error masking for non-operational / unexpected exceptions.
- `Logger` log level filtering and structured JSON payload formatting.
- `createEventEnvelope` CloudEvents v1.0 standard compliance.
- `validateEventEnvelope` structural validation and error reporting.
- Zod schema validation for UUIDs, Indian GSTINs, and formatted `ValidationError` dispatching.

#### `apps/api/gateway` Integration Tests (`apps/api/gateway/tests/health.test.js`)
- `GET /health`: Verifies HTTP 200, status `'ok'`, process uptime, node version, and memory usage.
- `GET /`: Verifies service root descriptor and status `'operational'`.
- `GET /unmatched-route`: Verifies 404 response structured according to the standard `@vyapaar/shared` error envelope, with `x-correlation-id` validation.

---

## 3. Planned Testing Framework for Business Modules (Module 1+)

- **Database Testing**: Testcontainers for ephemeral PostgreSQL instances during integration runs.
- **Message Broker Testing**: Ephemeral RabbitMQ containers verifying message publication, subscription, and DLQ routing.
- **E2E Browser Testing**: Playwright test suites covering critical enterprise journeys (e.g., user signup, sales order creation, GST invoice checkout).

