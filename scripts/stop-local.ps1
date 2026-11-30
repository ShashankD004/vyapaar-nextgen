$ErrorActionPreference = 'SilentlyContinue'
$root = Split-Path -Parent $PSScriptRoot
$pidFile = Join-Path $root '.local-pids'

if (Test-Path $pidFile) {
  $pids = Get-Content $pidFile
  foreach ($id in $pids) {
    if ($id -match '^\d+$') {
      Stop-Process -Id ([int]$id) -Force
    }
  }
  Remove-Item $pidFile -Force
}

Write-Host 'Stopping Docker infrastructure (preserving persistent volumes)...'
docker compose stop redis rabbitmq
Write-Host 'Vyapaar NextGEN stopped safely.'
