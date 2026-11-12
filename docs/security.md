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

---

## 6. Access Control & Authorization Security (Module 4 Implemented)

### 6.1. Granular Principle of Least Privilege
- The platform enforces 32 distinct permissions across all operations.
- Roles are granular collections of explicit capabilities; no wildcard `*` permissions are granted or permitted in custom roles.

### 6.2. System Role Immutability
- System roles (`business_owner`, `admin`, `finance_manager`, `accountant`, `collections_agent`, `viewer`) are global templates marked `is_system = true` and `is_protected = true`.
- Attempting to update their name, modify their description, replace their permissions, or archive them is blocked with `403 Forbidden`.

### 6.3. Sole Business Owner Invariant Protection
- An organization must always retain at least one active Business Owner assignment.
- Attempting to revoke the last remaining active `business_owner` role assignment in an organization is blocked with `403 Forbidden` (`FORBIDDEN`).

### 6.4. Privilege Escalation Prevention
- To assign the `business_owner` role, the actor user MUST already possess the `roles.manage` permission (or be an active Business Owner).
- Lower-tier administrators cannot escalate themselves or other users into the `business_owner` role.

### 6.5. Two-Tier Cache Isolation & Coherence
- Permission sets are cached under `perms:{organizationId}:{userId}` with a 300-second TTL.
- In-memory fallback map prevents cache outage failures when Redis is offline.
- Cache entries are invalidated immediately upon:
  - Role permission updates.
  - Role assignment revocation.
  - Organization suspension events (`organization.suspended.v1`).
  - Member removal events (`membership.removed.v1`).

### 6.6. Database Boundary Isolation
- Access Control Microservice validates Auth Service JWTs via the shared secret and issuer verification.
- Organization context is verified via request headers and middleware.
- Zero cross-database foreign keys or joins against Auth or Organizations database tables.

---

## 7. Customer Master Data Security & Isolation (Module 5 Implemented)

- **Strict Deny-by-Default Authorization**: Customers Service never allows unauthenticated or unpermissioned fallback access in any environment. Every route enforces `customers.read`, `customers.create`, `customers.update`, or `customers.archive` via propagated permissions, token claims, or live Module 4 `/api/v1/access-control/authorize` evaluation.
- **Anti-Tampering Tenant Context**: `organization_id` / `organizationId` submitted in request bodies is stripped and ignored; tenant ownership is strictly derived from validated authentication and `X-Organization-Id` context.
- **RabbitMQ Suspension Enforcement**: Subscribes to `organization.suspended.v1`, `organization.reactivated.v1`, `membership.updated.v1`, and `membership.removed.v1` to block suspended tenants and suspended/removed members immediately (`403 Forbidden`).
- **Elevated Manual Code Override**: Manually specifying `customerCode` is rejected with `403 Forbidden` unless the actor possesses `customers.update` or `roles.manage` permission.

---

## 8. Product & Service Catalogue Security (Module 6 Implemented)

- **17 Granular `products.*` Permissions**: Fine-grained capability checks enforced on every endpoint (`products.read`, `products.create`, `products.update`, `products.archive`, `products.restore`, `products.price.read`, `products.price.update`, `products.cost.read`, `products.cost.update`, `products.categories.*`, `products.units.*`, `products.tax.*`, `products.duplicates.check`, `products.activity.read`).
- **Sensitive Field Redaction (`products.cost.read`)**: Internal `purchase_cost`, `previous_purchase_cost`, and `new_purchase_cost` fields are stripped from API responses for callers lacking `products.cost.read` (e.g., Viewer or Collections Agent roles).
- **Separate Price/Cost Modification Gates**: Updating `sellingPrice` requires `products.price.update`, and setting/updating `purchaseCost` requires `products.cost.update`.
- **Cross-Tenant Reference Protection**: Product creation/updates verify referenced `categoryId`, `subcategoryId`, `unitId`, and `taxCategoryId` belong either to the caller's organization or global immutable system defaults.
- **Anti-Spoofing & Suspension Sync**: Token `organizationId` mismatches against `x-organization-id` return `403 Forbidden`, and RabbitMQ consumer suspends access immediately upon tenant/member suspension.
