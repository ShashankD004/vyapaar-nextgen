# Module 21 — File Storage Microservice (`@vyapaar/file-storage`)

## 1. Overview & Purpose

The **File Storage Microservice** (`apps/api/services/file-storage/`, Port `4021`) provides centralized, multi-tenant private object storage, magic-byte validation, SHA-256 integrity verification, versioning, legal holds, and quota enforcement across Vyapaar NextGEN.

---

## 2. Database Schema & Migrations

Migration: `apps/api/services/file-storage/migrations/20261121000001-create-file-storage-tables.cjs`

- `file_records`: Ownership, non-guessable `storage_key`, SHA-256 checksum, `status` (`PENDING_UPLOAD`, `AVAILABLE`, `REJECTED`, `QUARANTINED`, `ARCHIVED`, `EXPIRED`, `DELETED`), `scan_status` (`scan_unavailable`, `scan_completed_clean`, `scan_quarantined`), `legal_hold`, `expires_at`
- `file_versions`: Version history preserving checksums & uploaders
- `upload_sessions`: Quota-reserved upload sessions
- `file_shares`: Organization-scoped expiring/revocable share tokens (stored hashed)
- `file_access_logs`: Audit trail for uploads, downloads, deletions, and integrity checks
- `outbox_events` & `processed_events`

---

## 3. Storage Providers & Security Controls

- **Local Development Adapter** (`local-storage.adapter.js`): Stores objects in a private directory outside Express static assets (`FILE_STORAGE_LOCAL_DIR`), blocking `..` / path traversal.
- **Production S3-Compatible Adapter** (`s3-storage.adapter.js`): Configurable via `FILE_STORAGE_PROVIDER=s3`, `FILE_STORAGE_S3_BUCKET`, `FILE_STORAGE_S3_REGION`, `FILE_STORAGE_S3_ENDPOINT` (zero hardcoded credentials).
- **Magic-Byte Validation** (`file-validator.js`): Rejects `.exe`, `.bat`, `.sh`, `.js`, `.html`, `.svg`, and validates binary file headers (`%PDF-`, PNG, JPEG, OOXML `PK`) independently of client MIME headers.
- **Malware Scan Distinction**: Explicitly distinguishes `validated_structural_only` + `scan_unavailable` when no external malware scanner is bound; never falsely marks unscanned files as malware-free.
