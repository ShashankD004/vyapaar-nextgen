# Security Architecture & Policies

## 1. Security Overview

Security in Vyapaar NextGEN is built on a **defense-in-depth** model across the perimeter, network, application, authentication, multi-tenancy, and data layers.

---

## 2. Perimeter & Edge Security (Module 1 Implemented)

### 2.1. HTTP Security Headers (Helmet)
The API Gateway enforces HTTP security headers via `helmet()`:
- **X-Content-Type-Options**: `nosniff` prevents MIME-type sniffing.
- **X-Frame-Options**: `SAMEORIGIN` protects against clickjacking while allowing Swagger UI frames if needed.
- **Strict-Transport-Security (HSTS)**: Forces encrypted HTTPS communication.
- **X-XSS-Protection**: Disables insecure legacy browser XSS filters.
- **Content-Security-Policy (CSP)**: Mitigates code injection attacks.

### 2.2. CORS Allowlist
Access to the API Gateway is strictly limited to authorized origins:
- Configured via `CORS_ORIGIN` (default: `http://localhost:5173,http://127.0.0.1:5173`).
- Requests from unauthorized origins are rejected with `403 Forbidden` (`FORBIDDEN`).
- Preflight (`OPTIONS`) caching and allowed header restriction (`Authorization`, `Content-Type`, `x-correlation-id`).

### 2.3. Request Throttling & Rate Limiting
- Employs `express-rate-limit` using a sliding-window algorithm.
- Default limit: 100 requests per 60-second window per IP at the Gateway.
- Sensitive authentication routes (login, forgot-password, reset-password) enforce stricter thresholds.
- Excess requests receive `429 Too Many Requests` (`RATE_LIMIT_EXCEEDED`) with standard `RateLimit-*` headers.

### 2.4. Safe Body Parsing & Payload Limiting
- JSON body payload parser is restricted to `1MB` by default (`BODY_LIMIT`).
- Malformed JSON syntax errors are captured safely and mapped to `400 Bad Request` (`BAD_REQUEST`) without leaking node parser internals.

### 2.5. Credential Redaction in Logging
The gateway and services use Pino structured logging with strict redaction paths:
- `req.headers.authorization`
- `req.headers.cookie`
- `req.headers['x-api-key']`
- `body.password`, `body.newPassword`, `body.token`, `body.secret`, `body.refreshToken`
All sensitive fields are replaced with `[REDACTED]`.

### 2.6. Header Sanitization & Anti-Spoofing
The service proxy abstraction strips client-supplied `x-organization-id` and `x-tenant-id` headers, preventing unauthorized tenant boundary traversal.

---

## 3. Infrastructure & Network Security (Module 0 & 1)

### 3.1. Localhost Binding
All containerized infrastructure services in `docker-compose.yml` are strictly bound to loopback addresses:
- PostgreSQL: `127.0.0.1:5433:5432`
- Redis: `127.0.0.1:6379:6379`
- RabbitMQ: `127.0.0.1:5672:5672` (AMQP), `127.0.0.1:15672:15672` (Management)

### 3.2. Secret Isolation
- Sensitive credentials are loaded via environment variables (`.env`).
- `.env` is explicitly registered in `.gitignore` to prevent credential leakage into source control.
- `.env.example` provides sanitized developer templates with placeholders.

---

## 4. Authentication & Identity Security (Module 2 Implemented)

### 4.1. Password Hashing & Complexity
- Passwords must contain at least 8 characters, 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special symbol.
- Passwords are encrypted using `bcryptjs` with **12 salt rounds**, rendering offline dictionary and rainbow table attacks computationally infeasible.
- Passwords are never returned in responses or exposed in log outputs.

### 4.2. Short-Lived Access Tokens (JWT)
- Access tokens expire in **15 minutes** (configurable via `ACCESS_TOKEN_TTL`).
- Conforms to RFC 7519 with standard claims: `sub` (user UUID), `email`, `iss` (`vyapaar.auth`), `aud` (`vyapaar.client`), `iat`, `exp`, and a unique `jti` (UUID).
- Signed with HMAC-SHA256 using a minimum 32-character secret (`JWT_ACCESS_SECRET`).

### 4.3. Opaque Refresh Tokens & Database Hashing
- Refresh tokens are generated as 32-byte CSPRNG hex strings (`crypto.randomBytes(32)`).
- The raw refresh token is provided to the client once; only its cryptographic **SHA-256 hash** is persisted in `auth_refresh_sessions`.
- Database compromise cannot leak usable refresh tokens.

### 4.4. Token Family Rotation & Reuse Detection
- Every login initiates a new `token_family_id`.
- Refreshing a token generates a new refresh token and invalidates the previous token (`revoked_at = NOW()`), linking them in a linear rotation chain.
- If a revoked token is presented for refresh (indicating token interception or replay attack), the system triggers **automatic reuse detection**: all sessions associated with that entire `token_family_id` are immediately revoked in a single database transaction, neutralizing compromised sessions.

### 4.5. Multi-Device Session Revocation
- **Device Logout (`POST /logout`)**: Revokes the specific refresh session.
- **Global Logout (`POST /logout-all`)**: Revokes all active refresh sessions belonging to the user across all devices.

### 4.6. Timing Attack Resistance
- Token comparison operations utilize `crypto.timingSafeEqual` over fixed-length SHA-256 buffer digests to prevent side-channel timing analysis.

### 4.7. Anti-User Enumeration
- Failed login attempts return uniform generic responses (`Invalid email or password`) regardless of whether the email exists.
- Forgot-password requests return generic confirmations regardless of email presence.

---

## 5. Multi-Tenancy & Governance Security (Module 3 Implemented)

### 5.1. Multi-Tenant Context Enforcement
- Every request to an organization-scoped endpoint must pass through `organizationContext` middleware.
- Verifies that `req.user.id` has an active record in `organization_members` for the targeted organization.
- Cross-tenant queries are rejected with `403 Forbidden` (`FORBIDDEN`).
- Suspended organizations are immediately blocked from business operations (`403 Forbidden`).

### 5.2. Critical Owner Invariant Safeguards
- An organization must always retain at least one active `owner`.
- The system strictly forbids demoting, suspending, or removing the last remaining active owner (`403 Forbidden`).
- Admins cannot modify or remove owners.

### 5.3. Cryptographic Invitation Security
- Invitation tokens are generated as 32-byte CSPRNG hex values.
- Only SHA-256 hashes are stored in `organization_invitations`.
- **Identity-Locked Invitation Acceptance**: When accepting an invitation, the authenticated user's email MUST match `invited_email` (`403 Forbidden` on mismatch). This prevents token theft / forwarding attacks.
- Tokens are strictly single-use and bound to a 7-day TTL.

### 5.4. Database Isolation & Zero Cross-DB Coupling
- The Organizations Microservice NEVER queries or joins with the Auth Service database.
- Caller identity is determined exclusively by verifying the signed JWT issued by Auth Service.
- User IDs are stored as logical UUID references without cross-database foreign key constraints.
