param(
  [string]$Database = 'vyapaar_nextgen',
  [string]$OutputDir = (Join-Path $PSScriptRoot '..\backups')
)

$ErrorActionPreference = 'Stop'

# Load MYSQL_PWD from .env (DB_PASSWORD or DATABASE_URL) without printing it
$envFile = Join-Path $PSScriptRoot '..\.env'
if (Test-Path $envFile) {
  $line = Get-Content $envFile | Where-Object { $_ -match '^DB_PASSWORD=' } | Select-Object -First 1
  if ($line) {
    $env:MYSQL_PWD = ($line -split '=', 2)[1].Trim()
  } else {
    $urlLine = Get-Content $envFile | Where-Object { $_ -match '^DATABASE_URL=mysql://[^:]+:([^@]+)@' } | Select-Object -First 1
    if ($urlLine -and $urlLine -match '^DATABASE_URL=mysql://[^:]+:([^@]+)@') {
      $env:MYSQL_PWD = [uri]::UnescapeDataString($Matches[1])
    }
  }
}

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null
$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupFile = Join-Path $OutputDir "$Database-$timestamp.sql"

$mysqldump = 'C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqldump.exe'
if (-not (Test-Path $mysqldump)) {
  $mysqldump = 'mysqldump'
}

& $mysqldump --host=localhost --port=3306 --user=root --single-transaction --routines --triggers $Database | Out-File -FilePath $backupFile -Encoding utf8

if ((Test-Path $backupFile) -and ((Get-Item $backupFile).Length -gt 0)) {
  Write-Host "BACKUP_OK: $backupFile ($((Get-Item $backupFile).Length) bytes)"
} else {
  throw "Backup failed or produced an empty file: $backupFile"
}
