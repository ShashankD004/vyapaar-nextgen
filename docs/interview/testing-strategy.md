# Interview Prep: Testing Strategy

- **Backend**: Vitest + Supertest (`sqlite::memory:` for fast isolated unit/integration runs) and Node test runner (`@vyapaar/gateway`, `@vyapaar/shared`).
- **Frontend**: Vitest + React Testing Library (`jsdom`) across all 17 feature test files.
- **Coverage Areas**: Financial `BigInt` precision, CWE-1236 CSV/XLSX formula neutralization, magic-byte file signature validation, dual-control separation of duties, break-glass expiry, and tenant isolation.
