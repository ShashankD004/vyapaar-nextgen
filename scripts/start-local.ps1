$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host '1. Starting Docker infrastructure (redis, rabbitmq)...'
docker compose up -d redis rabbitmq

Write-Host '2. Checking MySQL80 service...'
$mysql = Get-Service MySQL80 -ErrorAction SilentlyContinue
if ($null -eq $mysql -or $mysql.Status -ne 'Running') {
  throw 'MySQL80 service is not running. Please start MySQL80 first.'
}

$procs = @(
  @{ Name = 'gateway'; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/gateway/src/server.js') },
  @{ Name = 'auth'; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/auth/src/server.js') },
  @{ Name = 'organizations'; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/organizations/src/server.js') },
  @{ Name = 'access-control'; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/access-control/src/server.js') },
  @{ Name = 'customers'; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/customers/src/server.js') },
  @{ Name = 'products'; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/products/src/server.js') },
  @{ Name = 'invoices'; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/invoices/src/server.js') },
  @{ Name = 'payments'; Cmd = 'node'; Args = @('--env-file=.env', 'apps/api/services/payments/src/server.js') }
)

$pids = @()
foreach ($p in $pids) {}
foreach ($svc in $procs) {
  $proc = Start-Process -FilePath $svc.Cmd -ArgumentList $svc.Args -WorkingDirectory $root -WindowStyle Minimized -PassThru
  $pids += $proc.Id
}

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
