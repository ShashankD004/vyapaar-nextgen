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

---

## 2. Test Execution in Module 1

### 2.1. Monorepo Scripts
- **Run all tests**: `npm run test` (executes tests across all configured workspaces).
- **Run gateway tests**: `npm run test --workspace=@vyapaar/gateway`.
- **Run static linting**: `npm run lint` (ESLint 9 verification).
- **Run production build**: `npm run build` (builds frontend with Vite and validates syntax across Node workspaces).

### 2.2. Test Suites Implemented

#### `apps/api/gateway` Integration Tests (`apps/api/gateway/tests/gateway.test.js` & `health.test.js`)
- `GET /health`: Verifies HTTP 200, status `'ok'`, process uptime, node version, and memory usage.
- `GET /ready`: Verifies HTTP 200, readiness status `'ready'`, memory and uptime checks.
- `GET /`: Verifies service root descriptor and status `'operational'`.
- `GET /api/v1`: Verifies API v1 metadata, active service count (0 in Module 1), and docs link.
- `GET /api/v1/docs/`: Verifies Swagger UI HTML rendering.
- `GET /api/v1/docs/openapi.json`: Verifies OpenAPI 3.0 specification JSON schema.
- `GET /unmatched-route`: Verifies 404 response structured according to standard `@vyapaar/shared` error envelope, with `x-correlation-id`.
- `POST malformed JSON`: Verifies 400 Bad Request syntax error handling.
- `CORS allowlist & rejection`: Verifies authorized origins receive CORS headers and unauthorized origins receive 403 Forbidden.
- `Rate limiting`: Verifies threshold enforcement and 429 Too Many Requests response.
- `Correlation IDs`: Verifies client correlation ID preservation and auto-generation when omitted.
- `Header sanitization`: Verifies removal of spoofable client headers (`x-organization-id`, `x-tenant-id`).

#### `@vyapaar/shared` Unit Tests (`packages/shared/tests/shared.test.js`)
- `AppError` and custom subclass creation (status codes, operational flags, timestamp).
- `formatErrorResponse` structure and correlation ID attachment.
- Internal error masking for non-operational / unexpected exceptions.
- `Logger` log level filtering and structured JSON payload formatting.
- `createEventEnvelope` CloudEvents v1.0 standard compliance.
- `validateEventEnvelope` structural validation and error reporting.
- Zod schema validation for UUIDs, Indian GSTINs, and formatted `ValidationError` dispatching.

---

## 3. Test Results Summary

| Workspace | Test File | Tests Passed | Tests Failed |
| :--- | :--- | :--- | :--- |
| `apps/api/gateway` | `tests/gateway.test.js` & `health.test.js` | 17 | 0 |
| `packages/shared` | `tests/shared.test.js` | 12 | 0 |
| `apps/web` | Syntax & build check | 1 | 0 |
| **Total** | | **30** | **0** |
