# Architecture Note: File Storage Integration Boundaries

1. **Exports & Reporting Integration**: Exports (`4015`) retains export job definitions and processing; File Storage (`4021`) owns private object storage, retention, and integrity metadata.
2. **Invoices & Credit Notes Immutability**: Financial PDFs owned by `invoices` or `credit_notes` cannot be overwritten via direct file versioning (`409 IMMUTABLE_FINANCIAL_DOCUMENT`) and require explicit retention overrides (`409 RETENTION_PROTECTED`) or release of `legal_hold` before deletion.
3. **Subscriptions Quota Integration**: File Storage queries Subscriptions (`GET /api/v1/subscriptions/usage/storage_bytes`) for organization storage limits, counting `AVAILABLE`, `UPLOADED`, `VALIDATING`, `ARCHIVED`, and active `PENDING` upload session reservations toward quota.
