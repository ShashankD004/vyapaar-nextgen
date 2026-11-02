# API Gateway Documentation

## 1. Overview & General Conventions

The Vyapaar NextGEN API Gateway (`apps/api/gateway`) serves as the central reverse proxy and policy enforcement point for all external client traffic.

- **Base URL (Local Development)**: `http://localhost:4000`
- **Supported Content-Type**: `application/json`
- **Security Headers**: Enforced via Helmet (HSTS, X-Content-Type-Options, Frameguard, etc.)
- **CORS Configuration**: Restricted to verified frontend origins (e.g., `http://localhost:5173`)
- **Tracing Header**: `x-correlation-id` returned on every response.

> **Module 0 Scope Note:**
> In Module 0, only foundational edge routes (`GET /health` and `GET /`) are implemented. Business domain routes (`/api/v1/*`) are documented below as design blueprints for upcoming modules.

---

## 2. Implemented Endpoints (Module 0)

### 2.1. Health Check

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
  "environment": "development",
  "timestamp": "2026-11-02T16:15:00.000Z",
  "uptimeSeconds": 142,
  "nodeVersion": "v24.20.0",
  "memory": {
    "heapUsedMb": 28.45,
    "heapTotalMb": 34.22,
    "rssMb": 68.12
  }
}
```

### 2.2. Service Root Information

Provides top-level gateway identifier and navigational links.

- **Method**: `GET`
- **Path**: `/`
- **Authentication**: None (Public)
- **Response Code**: `200 OK`

#### Response Body:
```json
{
  "name": "Vyapaar NextGEN API Gateway",
  "version": "0.1.0",
  "status": "operational",
  "documentation": "/docs",
  "health": "/health"
}
```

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
    "timestamp": "2026-11-02T16:15:00.000Z",
    "correlationId": "0bf7677f-1d48-4cb3-a550-e4ea6c28fdb7"
  }
}
```

---

## 4. Planned Route Architecture (Modules 1&ndash;10)

| Route Prefix | Target Microservice | Planned Phase |
| :--- | :--- | :--- |
| `/api/v1/auth/*` | Auth Service | Module 1 |
| `/api/v1/orgs/*` | Organization Service | Module 1 |
| `/api/v1/customers/*` | Customer Service | Module 2 |
| `/api/v1/vendors/*` | Vendor Service | Module 2 |
| `/api/v1/catalog/*` | Catalog Service | Module 3 |
| `/api/v1/inventory/*` | Inventory Service | Module 3 |
| `/api/v1/orders/*` | Order Service | Module 4 |
| `/api/v1/invoices/*` | Invoicing Service | Module 4 |
| `/api/v1/payments/*` | Payment Service | Module 5 |
| `/api/v1/accounting/*` | Accounting Service | Module 5 |
| `/api/v1/tax/*` | Tax Service | Module 6 |
| `/api/v1/banking/*` | Banking Service | Module 6 |
| `/api/v1/payroll/*` | Payroll Service | Module 7 |
| `/api/v1/documents/*` | Document Service | Module 7 |
| `/api/v1/notifications/*`| Notification Service | Module 8 |
| `/api/v1/storage/*` | Storage Service | Module 8 |
| `/api/v1/search/*` | Search Service | Module 9 |
| `/api/v1/analytics/*` | Analytics Service | Module 9 |
| `/api/v1/audit/*` | Audit Service | Module 9 |
| `/api/v1/workflow/*` | Workflow Service | Module 10 |
| `/api/v1/ai/*` | AI Assistant Service | Module 10 |
| `/api/v1/integrations/*`| Integration Service | Module 10 |

