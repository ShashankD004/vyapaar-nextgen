# Security Architecture & Policies

## 1. Security Overview

Security in Vyapaar NextGEN is built on a **defense-in-depth** model across the perimeter, network, application, and data layers.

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
- Default limit: 100 requests per 60-second window per IP.
- Excess requests receive `429 Too Many Requests` (`RATE_LIMIT_EXCEEDED`) with standard `RateLimit-*` headers.

### 2.4. Safe Body Parsing & Payload Limiting
- JSON body payload parser is restricted to `1MB` by default (`BODY_LIMIT`).
- Malformed JSON syntax errors are captured safely and mapped to `400 Bad Request` (`BAD_REQUEST`) without leaking node parser internals.

### 2.5. Credential Redaction in Logging
The gateway uses Pino structured logging with strict redaction paths:
- `req.headers.authorization`
- `req.headers.cookie`
- `req.headers['x-api-key']`
- `body.password`, `body.token`, `body.secret`, `body.refreshToken`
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
