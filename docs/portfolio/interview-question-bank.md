# Vyapaar NextGEN — Interview Question Bank

1. **Why microservices + API Gateway?**
   - Isolates domain boundaries (Auth, Invoices, Payments, Reconciliation, Collections, Analytics, Forecasting) while providing a single hardened edge (`:4000`) for rate limiting, CORS, `helmet`, correlation IDs, and OpenAPI docs.
2. **How is financial precision guaranteed?**
   - `@vyapaar/shared/money` converts amounts to `BigInt` minor units before arithmetic, eliminating IEEE-754 floating-point drift, backed by `DECIMAL(18, 2)` in MySQL 8.x.
3. **How does the Transactional Outbox prevent lost or duplicate events?**
   - Domain state changes and `outbox_events` rows are written in the same MySQL transaction; consumers record `event_id` in `processed_events` for idempotency.
4. **How are backups and restores verified?**
   - `scripts/backup-mysql.ps1` uses `mysqldump --single-transaction`; `scripts/restore-mysql.ps1` validates non-empty files, requires explicit confirmation, and was verified against disposable database `vyapaar_restore_test` (`55 tables`).
