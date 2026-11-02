# Security Architecture & Policies

## 1. Security Overview

Security in Vyapaar NextGEN is built on a **defense-in-depth** model across the perimeter, network, application, and data layers.

> **Module 0 Scope Note:**
> In Module 0, perimeter security at the API Gateway (Helmet headers, CORS restrictions, input payload size limiting), environment variable credential isolation, and local-only Docker binding (`127.0.0.1`) are enforced. Identity management, JWT verification, and RBAC authorization will be introduced in Module 1.

---

## 2. Perimeter & Edge Security (Module 0 Implemented)

### 2.1. HTTP Security Headers (Helmet)
The API Gateway initializes `helmet()` middleware by default to enforce:
- **X-Content-Type-Options**: `nosniff` prevents MIME-type sniffing.
- **X-Frame-Options**: `DENY` prevents clickjacking attacks.
- **Strict-Transport-Security (HSTS)**: Forces encrypted HTTPS communication.
- **X-XSS-Protection**: Disables insecure legacy browser XSS filters.
- **Content-Security-Policy (CSP)**: Mitigates code injection attacks.

### 2.2. CORS (Cross-Origin Resource Sharing)
Access to the API Gateway is strictly limited to authorized origins:
- `http://localhost:5173` (Frontend dev server)
- `http://127.0.0.1:5173`
- Preflight (`OPTIONS`) caching and allowed header restriction (`Authorization`, `Content-Type`, `x-correlation-id`).

### 2.3. Request Limiting
- Body payload parser limit is restricted to `1MB` to protect against memory exhaustion denial-of-service (DoS) attempts.

---

## 3. Infrastructure & Network Security (Module 0 Implemented)

### 3.1. Localhost Binding
All containerized infrastructure services in `docker-compose.yml` are strictly bound to loopback addresses:
- PostgreSQL: `127.0.0.1:5432:5432`
- Redis: `127.0.0.1:6379:6379`
- RabbitMQ: `127.0.0.1:5672:5672` (AMQP), `127.0.0.1:15672:15672` (Management)

This ensures no development database or broker port is accidentally exposed across public network interfaces or local area networks (LAN).

### 3.2. Secret Isolation
- Sensitive credentials (database passwords, Redis tokens, RabbitMQ credentials) are loaded via environment variables (`.env`).
- `.env` is explicitly registered in `.gitignore` to prevent credential leakage into source control.
- `.env.example` provides sanitized developer templates.

---

## 4. Planned Identity & Access Security (Module 1+)

- **Authentication**: Stateless JSON Web Tokens (JWT) signed using RS256 asymmetric keys.
- **Token Rotation**: Short-lived access tokens (15 minutes) paired with single-use rotating refresh tokens stored in Redis.
- **Password Hashing**: Argon2id or bcrypt (cost factor >= 12) with unique salts.
- **Authorization**: Fine-grained Role-Based Access Control (RBAC) with organization-level tenancy barriers.

