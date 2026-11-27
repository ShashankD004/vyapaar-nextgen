# Interview Prep: Docker & DevOps

- **Local Infrastructure**: `docker-compose.yml` defines MySQL 8.x, Redis 7, RabbitMQ 3.13, and containerized microservices with health checks and private internal networking.
- **CI/CD**: `.github/workflows/ci-cd.yml` runs `npm ci`, `npm test`, `npm run build --workspace=@vyapaar/web`, and `npm audit`, with gated `staging` (`develop`) and `production` (`main`) jobs.
