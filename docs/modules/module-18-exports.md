# Module 18 — Exports Service

## 1. Purpose
The Exports Service (`apps/api/services/exports/`, Port `4015`) orchestrates asynchronous, permission-verified, tenant-isolated business data exports across Customers, Products, Invoices, Payments, Credit Notes, Reconciliation, Collections, Communications, Audit, and Analytics.

## 2. Export Formats & Security
- **CSV**: RFC 4180 compliant with CWE-1236 spreadsheet formula injection neutralization (`=`, `+`, `-`, `@`, tab, CR prefixed with `'`, while preserving legitimate signed/unsigned financial numbers).
- **XLSX**: Pure Node.js OOXML `.xlsx` ZIP workbook with `Data` and `Metadata` sheets and spreadsheet formula sanitization.
- **PDF**: Pure Node.js PDF 1.4 summary/tabular report generator.
- **JSON**: Structured JSON with export metadata (`exportId`, `organizationId`, `generatedAt`, `filters`, `snapshotNote`).

## 3. Background Processing & Limits
- `EXPORTS_MAX_ROWS` (default `10000`)
- `EXPORTS_MAX_FILE_SIZE_BYTES` (default `25 MB`)
- `EXPORTS_MAX_DATE_RANGE_DAYS` (default `366`)
- `EXPORTS_DEFAULT_TTL_HOURS` (default `24`)
- `EXPORTS_MAX_CONCURRENT_PER_ORG` (default `5`)

## 4. API Endpoints (`/api/v1/exports`)
- `GET /templates`, `GET /formats`, `GET /stats`
- `POST /` — Queue an asynchronous export job (supports `Idempotency-Key`)
- `GET /`, `GET /:id`, `GET /:id/summary` — Export history, status, and checksums
- `POST /:id/cancel` — Cancel queued/processing export jobs
- `GET /:id/download` — Revalidates RBAC & expiry, verifies SHA-256 checksum, streams file
