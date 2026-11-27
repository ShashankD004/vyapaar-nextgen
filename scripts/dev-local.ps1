param(
  [ValidateSet('infra-up', 'infra-down', 'test', 'build', 'lint', 'health')]
  [string]$Action = 'health'
)

$ErrorActionPreference = 'Stop'

switch ($Action) {
  'infra-up' {
    docker compose up -d mysql redis rabbitmq
  }
  'infra-down' {
    docker compose down
  }
  'lint' {
    npm run lint
  }
  'test' {
    npm test
  }
  'build' {
    npm run build --workspace=@vyapaar/web
  }
  'health' {
    $ports = 4000..4023
    foreach ($p in $ports) {
      try {
        $res = Invoke-WebRequest -Uri "http://localhost:$p/health" -TimeoutSec 2 -UseBasicParsing
        Write-Host "Port $p : UP ($($res.StatusCode))"
      } catch {
        Write-Host "Port $p : DOWN"
      }
    }
  }
}
