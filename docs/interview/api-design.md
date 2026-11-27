# Interview Prep: API Design

- **REST + Versioned Prefix**: All endpoints are versioned under `/api/v1/*`.
- **Standardized Envelopes**: Success responses return `{ success: true, data }`; errors return `{ success: false, error: { code, message, details? } }` via centralized `errorHandler` and `AppError`.
- **Validation & OpenAPI**: Request payloads are validated with `zod`, and each service exposes `/docs/openapi.json`.
