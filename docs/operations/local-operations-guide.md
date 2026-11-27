# Local Operations & Development Guide (Windows PowerShell)

## Prerequisites

- Node.js `v24.x` / npm `11.x`
- MySQL Server `8.0.x` (`MySQL80` service running on `localhost:3306`)
- Docker Desktop (for `vyapaar-redis` and `vyapaar-rabbitmq`)

## Common Commands

```powershell
# 1. Start local infrastructure (Redis & RabbitMQ)
powershell -ExecutionPolicy Bypass -File scripts/dev-local.ps1 -Action infra-up

# 2. Run ESLint, tests, and frontend build
powershell -ExecutionPolicy Bypass -File scripts/dev-local.ps1 -Action lint
powershell -ExecutionPolicy Bypass -File scripts/dev-local.ps1 -Action test
powershell -ExecutionPolicy Bypass -File scripts/dev-local.ps1 -Action build

# 3. Check health of ports 4000-4023
powershell -ExecutionPolicy Bypass -File scripts/dev-local.ps1 -Action health

# 4. Backup MySQL
powershell -ExecutionPolicy Bypass -File scripts/backup-mysql.ps1
```

## Local URLs

- **Frontend**: `http://localhost:5173`
- **API Gateway**: `http://localhost:4000`
- **Swagger / OpenAPI**: `http://localhost:4000/api/v1/docs`
- **Gateway Health**: `http://localhost:4000/health`
