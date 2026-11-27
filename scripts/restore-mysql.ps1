param(
  [Parameter(Mandatory = $true)][string]$BackupFile,
  [Parameter(Mandatory = $true)][string]$TargetDatabase,
  [switch]$Force
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path $BackupFile)) {
  throw "Backup file not found: $BackupFile"
}
if ((Get-Item $BackupFile).Length -eq 0) {
  throw "Backup file is empty: $BackupFile"
}

if (-not $Force) {
  $confirm = Read-Host "Type 'RESTORE $TargetDatabase' to confirm destructive restore"
  if ($confirm -ne "RESTORE $TargetDatabase") {
    throw 'Restore cancelled by user.'
  }
}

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

$mysql = 'C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe'
if (-not (Test-Path $mysql)) {
  $mysql = 'mysql'
}

& $mysql --host=localhost --port=3306 --user=root -e "CREATE DATABASE IF NOT EXISTS ``$TargetDatabase``;"
Get-Content -Raw -Path $BackupFile | & $mysql --host=localhost --port=3306 --user=root $TargetDatabase

$tableCount = & $mysql --host=localhost --port=3306 --user=root -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = '$TargetDatabase';"
Write-Host "RESTORE_OK: $TargetDatabase ($tableCount tables)"
