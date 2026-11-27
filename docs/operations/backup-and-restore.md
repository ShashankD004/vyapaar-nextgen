# MySQL Backup & Restore Guide

## Manual Backup

```powershell
powershell -ExecutionPolicy Bypass -File scripts/backup-mysql.ps1
```

- Uses `mysqldump --single-transaction --routines --triggers` for InnoDB consistency.
- Reads credentials from `.env` (`DB_PASSWORD` or `DATABASE_URL`) without printing them.
- Writes timestamped `.sql` files to `backups/` (gitignored).

## Manual Restore (Disposable or Target Database)

```powershell
powershell -ExecutionPolicy Bypass -File scripts/restore-mysql.ps1 -BackupFile backups/<file>.sql -TargetDatabase <db_name>
```

- Verifies the backup file exists and is non-empty.
- Requires interactive confirmation (`RESTORE <db_name>`) unless `-Force` is explicitly passed.
- Verified against disposable database `vyapaar_restore_test` (`55 tables` restored from `111,430` bytes).
