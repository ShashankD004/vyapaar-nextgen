# Vyapaar NextGEN — Authentication Microservice (`auth-service`)

## 1. Overview & Architecture

The **Auth Service** is the central identity, session management, and authentication microservice for the Vyapaar NextGEN platform. It executes as an autonomous Node.js ES module microservice, communicating internally behind the API Gateway on port `4001` (configurable via `AUTH_PORT` or `PORT`).

### Core Responsibilities
- **User Registration**: Secure account onboarding with password complexity enforcement, duplicate email rejection (case-insensitive), and email verification token generation.
- **Email Verification**: Single-use cryptographic token verification with account activation.
- **Secure Authentication**: Constant-time password verification using bcrypt (12 salt rounds), issuing short-lived access JWTs (15m) and opaque refresh tokens (7d).
- **Refresh Token Rotation & Reuse Detection**: Single-use refresh tokens tracked within token families; automatic revocation of the entire family upon reuse attempts.
- **Session Management**: Session revocation per device (logout) or platform-wide (logout-all), tracked in PostgreSQL.
- **Password Reset**: Secure forgot-password flow with constant-time token comparison, 15-minute token TTL, and complete revocation of active sessions upon password reset.
- **Profile Inquiries (`/me`)**: Access-token-authorized current user retrieval with sensitive attribute redaction.
- **Observability & Health**: Structured JSON logging (Pino) with correlation ID tracing, health checks (`GET /health`), and interactive OpenAPI Swagger documentation (`/api/v1/auth/docs`).

---

## 2. Technology Stack

- **Runtime**: Node.js v24+ (ES Modules)
- **Framework**: Express.js with Helmet and CORS
- **Database**: PostgreSQL 17 (production/dev) via Sequelize ORM, SQLite in-memory for zero-dependency isolated unit testing
- **Cryptography & Security**:
  - `bcryptjs`: 12 rounds for password hashing
  - `crypto.randomBytes(32)`: High-entropy CSPRNG tokens
  - `crypto.createHash('sha256')`: Opaque token hashing for database storage
  - `crypto.timingSafeEqual`: Constant-time hash verification against timing attacks
  - `jsonwebtoken`: RFC 7519 compliant access tokens
- **Validation**: Zod schema validation
- **Logging**: Pino structured logger with sensitive field redaction
- **Testing**: Vitest & Supertest (31 automated unit and security tests)

---

## 3. Database Schema

All tables use the `auth_` namespace to ensure isolation within shared database environments:

### `auth_users`
| Column | Type | Constraints / Description |
|---|---|---|
| `id` | `UUID` | Primary Key, default `UUIDV4` |
| `first_name` | `VARCHAR(100)` | Not Null |
| `last_name` | `VARCHAR(100)` | Not Null |
| `email` | `VARCHAR(255)` | Not Null, Unique, Stored lowercase |
| `password_hash` | `VARCHAR(255)` | Not Null, bcrypt 12-round hash |
| `phone_number` | `VARCHAR(20)` | Nullable |
| `status` | `VARCHAR(20)` | Enum: `pending_verification`, `active`, `suspended`, `locked` (Default: `pending_verification`) |
| `is_email_verified` | `BOOLEAN` | Default: `false` |
| `email_verified_at` | `TIMESTAMPTZ` | Nullable |
| `last_login_at` | `TIMESTAMPTZ` | Nullable |
| `created_at` | `TIMESTAMPTZ` | Auto timestamp |
| `updated_at` | `TIMESTAMPTZ` | Auto timestamp |

### `auth_refresh_sessions`
| Column | Type | Constraints / Description |
|---|---|---|
| `id` | `UUID` | Primary Key, default `UUIDV4` |
| `user_id` | `UUID` | Foreign Key -> `auth_users.id` (ON DELETE CASCADE) |
| `token_hash` | `VARCHAR(64)` | SHA-256 hash of opaque refresh token (Unique) |
| `token_family_id` | `UUID` | Token family UUID for rotation & reuse tracking |
| `ip_address` | `VARCHAR(45)` | Client IP |
| `user_agent` | `TEXT` | Client User-Agent |
| `expires_at` | `TIMESTAMPTZ` | Not Null, Session expiration timestamp |
| `revoked_at` | `TIMESTAMPTZ` | Nullable, Revocation timestamp |
| `replaced_by_session_id` | `UUID` | Nullable, Forward pointer to newly rotated session |
| `created_at` | `TIMESTAMPTZ` | Auto timestamp |
| `updated_at` | `TIMESTAMPTZ` | Auto timestamp |

### `auth_password_reset_tokens`
| Column | Type | Constraints / Description |
|---|---|---|
| `id` | `UUID` | Primary Key, default `UUIDV4` |
| `user_id` | `UUID` | Foreign Key -> `auth_users.id` (ON DELETE CASCADE) |
| `token_hash` | `VARCHAR(64)` | SHA-256 hash of raw reset token (Unique) |
| `expires_at` | `TIMESTAMPTZ` | Not Null (TTL: 15 minutes) |
| `used_at` | `TIMESTAMPTZ` | Nullable, Marked upon successful reset |
| `created_at` | `TIMESTAMPTZ` | Auto timestamp |

### `auth_email_verification_tokens`
| Column | Type | Constraints / Description |
|---|---|---|
| `id` | `UUID` | Primary Key, default `UUIDV4` |
| `user_id` | `UUID` | Foreign Key -> `auth_users.id` (ON DELETE CASCADE) |
| `token_hash` | `VARCHAR(64)` | SHA-256 hash of raw verification token (Unique) |
| `expires_at` | `TIMESTAMPTZ` | Not Null (TTL: 24 hours) |
| `used_at` | `TIMESTAMPTZ` | Nullable, Marked upon verification |
| `created_at` | `TIMESTAMPTZ` | Auto timestamp |

---

## 4. API Endpoints

All endpoints are mounted under `/api/v1/auth`:

| Method | Path | Auth Required | Description |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | None | Register new user account |
| `POST` | `/api/v1/auth/verify-email` | None | Verify account via email token |
| `POST` | `/api/v1/auth/login` | None | Authenticate credentials & issue token pair |
| `POST` | `/api/v1/auth/refresh` | None | Rotate refresh token for new access + refresh pair |
| `POST` | `/api/v1/auth/logout` | None / Bearer | Revoke current refresh token session |
| `POST` | `/api/v1/auth/logout-all` | Bearer Token | Revoke all active sessions for current user |
| `GET` | `/api/v1/auth/me` | Bearer Token | Retrieve authenticated user profile |
| `POST` | `/api/v1/auth/forgot-password` | None | Initiate password reset email |
| `POST` | `/api/v1/auth/reset-password` | None | Reset password using token & revoke all sessions |
| `GET` | `/health` | None | Liveness and service metadata probe |
| `GET` | `/api/v1/auth/docs` | None | Swagger UI Interactive API documentation |
| `GET` | `/api/v1/auth/docs/openapi.json` | None | Raw OpenAPI 3.0 specification |

---

## 5. Security & Rotation Protocol

### Token Family Rotation & Reuse Detection
1. When a user logs in, a new `token_family_id` UUID is generated alongside an opaque CSPRNG refresh token.
2. The SHA-256 hash of the token is saved in `auth_refresh_sessions`.
3. When `/api/v1/auth/refresh` is requested:
   - The token is hashed and looked up in the database.
   - **Legitimate Rotation**: If the session exists and has NOT been revoked, it is marked as `revoked_at = now()`, a new session is created with the same `token_family_id`, and `replaced_by_session_id` points to the new session. A fresh access token and refresh token are returned.
   - **Reuse Detection**: If the session is already revoked, it indicates token theft or replay attack. The Auth Service immediately executes a batch revocation for **all** sessions belonging to that `token_family_id` and rejects the request with `401 Unauthorized`.

### Password Security & Anti-Enumeration
- Passwords must meet strict entropy: min 8 chars, 1 uppercase, 1 lowercase, 1 digit, 1 special character.
- Failed logins return identical generic error messages (`Invalid email or password`) regardless of whether the email exists.
- Forgot-password requests return generic success messages whether or not the account exists, preventing email harvesting.

---

## 6. Running & Verification

```bash
# Run Auth Service migrations
npm run migrate:auth

# Start Auth Service in standalone development mode
npm run dev:auth

# Run Auth Service automated test suite (31 tests)
npm --prefix apps/api/services/auth test

# Run monorepo checks
npm run lint
npm run test
npm run build
```

