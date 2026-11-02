# Vyapaar NextGEN — API Gateway Service

The API Gateway is the central reverse proxy, policy enforcement point, and ingress boundary for the Vyapaar NextGEN distributed enterprise platform.

---

## 1. Gateway Responsibilities

- **Perimeter Security**: Enforces HTTP security headers via Helmet, strict CORS allowlists, and body size limits.
- **Traffic Management & Protection**: Enforces sliding-window rate limiting to prevent abuse and denial of service.
- **Distributed Observability**: Injects and preserves request correlation IDs (`x-correlation-id`) and emits structured JSON logs via Pino with credential redaction.
- **Health & Readiness Probing**: Exposes `/health` (liveness) and `/ready` (dependency and memory readiness) endpoints for orchestrators and uptime probes.
- **Centralized Error Envelope**: Normalizes all unhandled operational and client errors into a standard schema without exposing stack traces in production.
- **Interactive Documentation**: Hosts OpenAPI 3.0 specs and interactive Swagger UI at `/api/v1/docs`.
- **Microservices Routing Abstraction**: Provides a secure proxy framework with header sanitization, configurable timeouts, and upstream circuit breaking for future domain services.

---

## 2. Request Lifecycle & Middleware Pipeline Order

Every incoming HTTP request transits a sequential pipeline:

```text
[Incoming HTTP Request]
          │
          ▼
1. Trust Proxy Configuration (Reverse proxy / ALB support)
          │
          ▼
2. Helmet Security Headers (CSP, HSTS, no-sniff, frameguard)
          │
          ▼
3. CORS Policy Check (Allowlist verification, OPTIONS preflight)
          │
          ▼
4. Correlation ID Assignment (x-correlation-id extraction or UUIDv4 generation)
          │
          ▼
5. Structured HTTP Request Logger (Pino with sensitive header/body redaction)
          │
          ▼
6. Global Rate Limiter (Sliding window rate limit token bucket)
          │
          ▼
7. Safe JSON Body Parser (1MB default limit with syntax error handling)
          │
          ▼
8. Application Router (Health, Readiness, API v1, Swagger UI)
          │
          ├── Unmatched URL ───> 9. 404 Not Found Handler
          │
          ▼
10. Centralized Error Handler (AppError format, stack trace suppression, structured logging)
          │
          ▼
[HTTP Response + x-correlation-id]
```

---

## 3. Endpoints Implemented

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Gateway root descriptor and system links |
| `GET` | `/health` | Public | Liveness probe: returns status, uptime, memory, and version |
| `GET` | `/ready` | Public | Readiness probe: validates runtime health, memory, and configuration |
| `GET` | `/api/v1` | Public | API v1 directory and active services count |
| `GET` | `/api/v1/docs/` | Public | Interactive Swagger UI documentation explorer |
| `GET` | `/api/v1/docs/openapi.json` | Public | Raw OpenAPI 3.0 specification document |

---

## 4. Environment Variables

| Variable | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | Number | `4000` | HTTP listening port |
| `NODE_ENV` | String | `development` | Environment (`development`, `test`, `production`) |
| `LOG_LEVEL` | String | `info` | Pino log level (`trace`, `debug`, `info`, `warn`, `error`) |
| `CORS_ORIGIN` | String | `http://localhost:5173,http://127.0.0.1:5173` | Comma-delimited list of permitted CORS origins |
| `RATE_LIMIT_WINDOW_MS`| Number | `60000` | Rate limiting window in milliseconds (1 minute) |
| `RATE_LIMIT_MAX_REQUESTS`| Number| `100` | Maximum allowed requests per window |
| `BODY_LIMIT` | String | `1mb` | Maximum permitted JSON request body payload |
| `REQUEST_TIMEOUT_MS` | Number | `30000` | Default timeout for internal upstream calls |

---

## 5. Local Startup Instructions

```powershell
# Run the API Gateway in development mode with auto-reload
npm run dev --workspace=@vyapaar/gateway

# Or using the root shortcut:
npm run dev:gateway
```

Once started, verify:
- Health: `curl http://localhost:4000/health`
- Readiness: `curl http://localhost:4000/ready`
- Swagger UI: Open in browser at `http://localhost:4000/api/v1/docs`

---

## 6. Testing Commands

```powershell
# Run API Gateway test suite
npm run test --workspace=@vyapaar/gateway

# Run full monorepo test suite
npm run test
```

---

## 7. Future Service Routing Strategy

The gateway includes a routing abstraction (`src/services/service-proxy.js` and `src/config/services.js`) designed for upcoming microservices:

1. **Header Sanitization**: Strip untrusted headers such as client-supplied `x-organization-id` or `x-tenant-id` to prevent privilege escalation.
2. **Upstream Timeouts**: Each service is configured with a dedicated timeout threshold via `AbortController`.
3. **Resilience & Circuit Breaking**: Upstream network failures are mapped to standardized `502 Bad Gateway` or `504 Gateway Timeout` errors.
4. **Registration Gate**: Only microservices marked as `enabled: true` are exposed through the `/api/v1/*` proxy layer, strictly preventing fake or dangling routes.
