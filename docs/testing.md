# Testing Strategy & Quality Assurance

## 1. Overview & Test Pyramid

Vyapaar NextGEN follows an automated testing strategy based on the standard testing pyramid:

```text
               / \
              /   \      E2E Tests (Playwright / Cypress) - Planned
             /     \
            /-------\    Integration Tests (Supertest, Ephemeral Upstream Mocks)
           /         \
          /-----------\  Unit & Security Tests (Vitest, SQLite In-Memory, Zod Contracts)
         /             \
        +---------------+
```

---

## 2. Test Execution in Module 2

### 2.1. Monorepo Scripts
- **Run all monorepo tests**: `npm run test` (executes across all workspaces).
- **Run Auth Service tests**: `npm --prefix apps/api/services/auth test` (Vitest).
- **Run Gateway tests**: `npm --prefix apps/api/gateway test` (`node --test`).
- **Run Shared package tests**: `npm --prefix packages/shared test` (`node --test`).
- **Run static linting**: `npm run lint` (ESLint 9 verification).
- **Run production build**: `npm run build` (Vite frontend build + Node syntax checks).

---

## 3. Test Suites Implemented

### 3.1. Authentication Microservice Tests (`apps/api/services/auth/tests/auth.test.js`)
The Auth Service test suite features **31 comprehensive automated security & workflow tests** running against an in-memory database:
1. **User Registration (`POST /api/v1/auth/register`)**:
   - Successful registration with valid data and verification token creation.
   - Case-insensitive duplicate email rejection.
   - Password complexity failure rejection (missing symbols/digits/length).
2. **Email Verification (`POST /api/v1/auth/verify-email`)**:
   - Successful verification and account activation.
   - Rejection of already used tokens.
   - Rejection of invalid, corrupted, or non-existent tokens.
3. **User Authentication (`POST /api/v1/auth/login`)**:
   - Successful login with credential verification, last_login_at update, and token issuance.
   - Generic error on incorrect password without user enumeration.
   - Rejection of disabled accounts (`status: suspended`).
   - Rejection of locked accounts (`status: locked`).
   - Route rate limiting enforcement.
4. **JWT Security & Validation**:
   - RFC 7519 standard claims (`sub`, `iss`, `aud`, `iat`, `exp`, `jti`).
   - Rejection of tampered or forged JWT signatures.
   - Rejection of expired access tokens.
5. **Refresh Token Rotation & Reuse Detection (`POST /api/v1/auth/refresh`)**:
   - Successful single-use rotation with new access and refresh token pair.
   - **Automatic reuse detection**: Presentation of an already revoked refresh token triggers immediate batch revocation of the entire token family.
   - Rejection of expired refresh tokens.
6. **Logout & Session Revocation**:
   - `POST /api/v1/auth/logout`: Revokes individual device session.
   - Safe idempotency on repeated logout calls.
   - `POST /api/v1/auth/logout-all`: Revokes all sessions belonging to the user.
7. **Current User Profile (`GET /api/v1/auth/me`)**:
   - Returns sanitized user profile with valid Bearer token.
   - 401 Unauthorized when Authorization header is absent.
   - 401 Unauthorized when Bearer token is invalid or expired.
8. **Password Reset Workflow**:
   - `POST /api/v1/auth/forgot-password`: Generates reset token without revealing email existence.
   - `POST /api/v1/auth/reset-password`: Verifies token, hashes new password with bcrypt (12 rounds), and revokes all active sessions.
   - Rejection of invalid, reused, or expired reset tokens.

### 3.2. API Gateway Integration Tests (`apps/api/gateway/tests/gateway.test.js` & `health.test.js`)
- Liveness (`/health`) and Readiness (`/ready`) endpoints.
- Gateway root metadata (`/`) and Service Directory (`/api/v1`) with active service verification (`auth-service`).
- Swagger UI HTML explorer and OpenAPI 3.0 raw specification rendering.
- Standard 404 error envelope and malformed JSON 400 error mapping.
- Strict CORS origin allowlist and unauthorized origin rejection (`403 Forbidden`).
- Distributed correlation ID extraction and client preservation (`x-correlation-id`).
- Rate limiting enforcement (`429 Too Many Requests`).
- Header sanitization (preserves allowed headers; strips spoofable tenant headers).
- **Service Proxy Integration**:
  - Forwards POST requests and correlation IDs downstream to upstream Auth Service.
  - Upstream connection failures mapped to `503 Service Unavailable`.
  - Upstream request timeouts mapped to `504 Gateway Timeout`.

### 3.3. Shared Foundation Tests (`packages/shared/tests/shared.test.js`)
- Operational error inheritance (`AppError`, `BadRequestError`, `GatewayTimeoutError`, `ServiceUnavailableError`).
- Standardized error response structure formatting and unexpected exception masking.
- Structured logger level thresholds and JSON entry formatting.
- CloudEvents v1.0 event envelope creation and validation.
- Common Zod validation primitives (UUID, Indian GSTIN, Indian PAN, Pagination).

---

## 4. Test Results Summary

| Workspace | Test Suite File | Test Framework | Tests Passed | Tests Failed | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `apps/api/services/auth` | `tests/auth.test.js` | Vitest 2.1 | **31** | 0 | **PASSED** |
| `apps/api/gateway` | `tests/gateway.test.js` & `health.test.js` | Node test runner | **20** | 0 | **PASSED** |
| `packages/shared` | `tests/shared.test.js` | Node test runner | **12** | 0 | **PASSED** |
| `apps/web` | `vite.config.js` | Node check | **Pass** | 0 | **PASSED** |
| **Total Monorepo** | **Full Verification** | - | **63** | **0** | **100% PASS** |
