# API Gateway Documentation

## 1. Overview & General Conventions

The Vyapaar NextGEN API Gateway (`apps/api/gateway`) serves as the central reverse proxy and policy enforcement point for all external client traffic.

- **Base URL (Local Development)**: `http://localhost:4000`
- **Supported Content-Type**: `application/json`
- **Security Headers**: Enforced via Helmet (HSTS, CSP, X-Content-Type-Options, Frameguard)
- **CORS Configuration**: Restricted to verified frontend origins via `CORS_ORIGIN` allowlist
- **Tracing Header**: `x-correlation-id` returned on every response
- **Rate Limiting**: Sliding window rate limits enforced (default 100 req/min per IP)
- **Interactive Documentation**: Available at `/api/v1/docs`

---

## 2. Implemented Endpoints (Module 1)

### 2.1. Liveness Health Check

Checks the operational status of the API Gateway, process runtime, uptime, and memory consumption.

- **Method**: `GET`
- **Path**: `/health`
- **Authentication**: None (Public)
- **Response Code**: `200 OK`

#### Response Body:
```json
{
  "status": "ok",
  "service": "api-gateway",
  "version": "0.1.0",
  "timestamp": "2026-11-02T16:55:00.000Z",
  "uptimeSeconds": 142,
  "nodeVersion": "v24.20.0",
  "memory": {
    "heapUsedMb": 28.45,
    "heapTotalMb": 34.22,
    "rssMb": 68.12
  }
}
```

### 2.2. Readiness Probe

Validates that system memory thresholds, uptime, and configuration parameters are healthy and ready to accept traffic.

- **Method**: `GET`
- **Path**: `/ready`
- **Authentication**: None (Public)
- **Response Code**: `200 OK` (or `503 Service Unavailable` if memory or configuration checks fail)

#### Response Body:
```json
{
  "ready": true,
  "status": "ready",
  "service": "api-gateway",
  "version": "0.1.0",
  "timestamp": "2026-11-02T16:55:00.000Z",
  "checks": {
    "configuration": {
      "status": "ok",
      "environment": "development",
      "service": "api-gateway"
    },
    "memory": {
      "status": "ok",
      "heapUsedMb": 28.45,
      "thresholdMb": 1024
    },
    "uptime": {
      "status": "ok",
      "uptimeSeconds": 142
    }
  }
}
```

### 2.3. API v1 Information

Returns API version identifier, active services count, documentation links, and correlation ID.

- **Method**: `GET`
- **Path**: `/api/v1`
- **Authentication**: None (Public)
- **Response Code**: `200 OK`

#### Response Body:
```json
{
  "name": "Vyapaar NextGEN API",
  "version": "v1",
  "status": "operational",
  "documentation": "/api/v1/docs",
  "correlationId": "8f43-41bb-92ac-7928d3ef04f2",
  "activeServicesCount": 0,
  "services": [],
  "note": "Module 1: API Gateway active. Business microservices will be registered sequentially in subsequent modules."
}
```

### 2.4. Interactive Swagger Documentation

- **Interactive UI**: `GET /api/v1/docs/` &mdash; Swagger UI explorer
- **OpenAPI Specification**: `GET /api/v1/docs/openapi.json` &mdash; Raw OpenAPI 3.0 specification document

---

## 3. Standard Error Envelope Format

All unhandled errors and operational client exceptions return a structured error response:

```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Endpoint not found: GET /api/v1/unknown",
    "statusCode": 404,
    "details": null,
    "timestamp": "2026-11-02T16:55:00.000Z",
    "correlationId": "0bf7677f-1d48-4cb3-a550-e4ea6c28fdb7"
  }
}
```
Stack traces are strictly suppressed in non-development environments.
