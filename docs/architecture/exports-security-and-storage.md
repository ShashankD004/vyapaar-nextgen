# Architecture: Exports Security & Private Storage

## 1. Zero Cross-Service Database Access
- Exports Service owns only `export_jobs`, `outbox_events`, and `processed_events`.
- Source datasets are retrieved exclusively via authenticated HTTP APIs (`SourceAdapterService.fetchChunked`) forwarding the caller's `Authorization` and `x-organization-id` headers.

## 2. Defense-in-Depth Authorization
1. **At Queue Time**: Verifies dataset export permission (e.g., `credit_notes.export`, `invoices.export`) and intersects requested `selectedColumns` with `allowedColumns` + `sensitiveColumns` (e.g., stripping `purchase_cost` if caller lacks `products.cost.read`).
2. **At Processing Time**: Revalidates permissions before fetching source records, preventing privilege escalation if access was revoked while queued.
3. **At Download Time**: Enforces requester ownership (or tenant admin `roles.read`), revalidates permission, verifies `expires_at`, and checks SHA-256 file integrity.

## 3. Private Tenant-Scoped File Storage
- Files are stored under `<EXPORTS_STORAGE_DIR>/<organizationId>/<jobId>.<ext>` with path-traversal guards (`path.resolve` boundary check) and automatic cleanup upon expiration.
