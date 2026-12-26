$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host '1. Starting Docker infrastructure (redis, rabbitmq)...'
docker compose up -d redis rabbitmq
if ($LASTEXITCODE -eq 0) {
  Write-Host '   Waiting for RabbitMQ readiness...'
  $ErrorActionPreference = 'Continue'
  for ($i = 0; $i -lt 30; $i++) {
    docker exec vyapaar-rabbitmq rabbitmq-diagnostics -q ping *> $null
    if ($LASTEXITCODE -eq 0) { break }
    Start-Sleep -Seconds 2
  }
  $ErrorActionPreference = 'Stop'
}

if (-not $env:RABBITMQ_URL) {
  $env:RABBITMQ_URL = 'amqp://vyapaar_admin:vyapaar_rabbit_dev_pass_2026@127.0.0.1:5672'
}

Write-Host '2. Checking MySQL80 service...'
$mysql = Get-Service MySQL80 -ErrorAction SilentlyContinue
if ($null -eq $mysql -or $mysql.Status -ne 'Running') {
  throw 'MySQL80 service is not running. Please start MySQL80 first.'
}

$procs = @(
  @{ Name = 'gateway'; Port = 4000; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/gateway/src/server.js') },
  @{ Name = 'auth'; Port = 4001; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/auth/src/server.js') },
  @{ Name = 'organizations'; Port = 4002; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/organizations/src/server.js') },
  @{ Name = 'access-control'; Port = 4003; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/access-control/src/server.js') },
  @{ Name = 'customers'; Port = 4004; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/customers/src/server.js') },
  @{ Name = 'products'; Port = 4005; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/products/src/server.js') },
  @{ Name = 'invoices'; Port = 4006; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/invoices/src/server.js') },
  @{ Name = 'payments'; Port = 4007; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/payments/src/server.js') },
  @{ Name = 'reconciliation'; Port = 4008; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/reconciliation/src/server.js') },
  @{ Name = 'collections'; Port = 4009; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/collections/src/server.js') },
  @{ Name = 'communications'; Port = 4010; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/communications/src/server.js') },
  @{ Name = 'intelligence'; Port = 4011; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/intelligence/src/server.js') },
  @{ Name = 'audit'; Port = 4012; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/audit/src/server.js') },
  @{ Name = 'notifications'; Port = 4013; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/notifications/src/server.js') },
  @{ Name = 'credit-notes'; Port = 4014; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/credit-notes/src/server.js') },
  @{ Name = 'exports'; Port = 4015; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/exports/src/server.js') },
  @{ Name = 'analytics'; Port = 4016; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/analytics/src/server.js') },
  @{ Name = 'reporting'; Port = 4017; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/reporting/src/server.js') },
  @{ Name = 'imports'; Port = 4018; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/imports/src/server.js') },
  @{ Name = 'forecasting'; Port = 4019; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/forecasting/src/server.js') },
  @{ Name = 'workflow'; Port = 4020; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/workflow/src/server.js') },
  @{ Name = 'file-storage'; Port = 4021; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/file-storage/src/server.js') },
  @{ Name = 'subscriptions'; Port = 4022; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/subscriptions/src/server.js') },
  @{ Name = 'platform-admin'; Port = 4023; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/platform-admin/src/server.js') }
)

$pids = @()
foreach ($svc in $procs) {
  $env:PORT = [string]$svc.Port
  $proc = Start-Process -FilePath $svc.Cmd -ArgumentList $svc.Args -WorkingDirectory $root -WindowStyle Minimized -PassThru
  $pids += $proc.Id
}
Remove-Item Env:PORT -ErrorAction SilentlyContinue

$web = Start-Process -FilePath 'npm.cmd' -ArgumentList @('run', 'dev:web') -WorkingDirectory $root -WindowStyle Minimized -PassThru
$pids += $web.Id

$pids | Set-Content (Join-Path $root '.local-pids')
Start-Sleep -Seconds 5

Write-Host ''
Write-Host 'Vyapaar NextGEN is starting!'
Write-Host '  Frontend:    http://localhost:5173'
Write-Host '  Login:       http://localhost:5173/login'
Write-Host '  API Gateway: http://localhost:4000'
Write-Host '  Swagger:     http://localhost:4000/api/v1/docs'
Write-Host 'To stop: .\scripts\stop-local.ps1'
