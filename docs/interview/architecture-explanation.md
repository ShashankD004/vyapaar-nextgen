# Interview Prep: Architecture Explanation

## Why Microservices?
Each business domain (Invoices, Payments, Reconciliation, Collections, Audit, Workflow, File Storage, Subscriptions, Platform Admin) has distinct consistency, scaling, and compliance requirements. Separating them enforces clear database ownership and prevents accidental coupling.

## How the API Gateway Works (`apps/api/gateway`)
- Single public entry point on Port `4000` with Helmet, CORS, rate limiting, Pino structured logging, correlation IDs (`x-correlation-id`), and Swagger UI (`/api/v1/docs`).
- Routes `/api/v1/<domain>` to internal services using `SERVICE_REGISTRY` (`apps/api/gateway/src/config/services.js`), with 20 active services enabled.
