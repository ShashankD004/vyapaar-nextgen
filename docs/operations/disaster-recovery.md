# Disaster Recovery & Service Resilience

## Docker Volume Persistence

- **Stop containers without data loss**: `docker compose down` (preserves named volumes for MySQL, Redis, RabbitMQ).
- **Destructive volume deletion (DO NOT RUN unless resetting)**: `docker compose down -v`.

## Service Recovery Behaviour

- **API Gateway (`:4000`)**: Stateless; restarts cleanly and proxies to all 23 registered services.
- **Microservices (`4001`–`4023`)**: Fail-fast if MySQL is unreachable at boot; RabbitMQ/Redis connections are non-blocking with retry/fallback.
- **Idempotency**: Financial and event-driven services use `outbox_events` and `processed_events` tables to prevent duplicate event processing on restart.
