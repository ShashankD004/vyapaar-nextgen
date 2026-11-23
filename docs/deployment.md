# Deployment Architecture & Operations Guide

## 1. Overview

Vyapaar NextGEN uses containerized infrastructure for reproducible local development and cloud-native Kubernetes deployment for staging and production environments.

> **Module 0 Scope Note:**
> In Module 0, local containerization via `docker-compose.yml` provides the foundation datastores (PostgreSQL, Redis, RabbitMQ) for the host-running API Gateway and Web frontend.

---

## 2. Local Development Environment (Module 0)

### 2.1. Infrastructure Services

| Service | Container Name | Image | Host Port | Health Check Mechanism |
| :--- | :--- | :--- | :--- | :--- |
| **PostgreSQL** | `vyapaar-postgres` | `postgres:16-alpine` | `127.0.0.1:5432` | `pg_isready -U vyapaar -d vyapaar_nextgen` |
| **Redis** | `vyapaar-redis` | `redis:7-alpine` | `127.0.0.1:6379` | `redis-cli ping` |
| **RabbitMQ** | `vyapaar-rabbitmq` | `rabbitmq:3.13-management-alpine` | `127.0.0.1:5672` (AMQP)<br>`127.0.0.1:15672` (UI) | `rabbitmq-diagnostics -q ping` |
| **Customers Service** (profile: `services`) | `vyapaar-customers` | Built from `apps/api/services/customers/Dockerfile` | Internal `4004` (`expose`) | HTTP `GET /health` |
| **Products Service** (profile: `services`) | `vyapaar-products` | Built from `apps/api/services/products/Dockerfile` | Internal `4005` (`expose`) | HTTP `GET /health` |
| **Invoices Service** (profile: `services`) | `vyapaar-invoices` | Built from `apps/api/services/invoices/Dockerfile` | Internal `4006` (`expose`) | HTTP `GET /health` |
| **Payments Service** (profile: `services`) | `vyapaar-payments` | Built from `apps/api/services/payments/Dockerfile` | Internal `4007` (`expose`) | HTTP `GET /health` |
| **Reconciliation Service** (profile: `services`) | `vyapaar-reconciliation` | Built from `apps/api/services/reconciliation/Dockerfile` | Internal `4008` (`expose`) | HTTP `GET /health` |
| **Collections Service** (profile: `services`) | `vyapaar-collections` | Built from `apps/api/services/collections/Dockerfile` | Internal `4009` (`expose`) | HTTP `GET /health` |

### 2.2. Common Lifecycle Commands

```bash
# 1. Start all infrastructure containers in background
npm run infra:up

# 2. Optional: Build and start containerized microservices (including Customers Service)
docker compose --profile services up -d --build

# 3. Check running container health and status
docker compose ps

# 3. Stop infrastructure containers
npm run infra:down

# 4. Start API Gateway in development mode
npm run dev:gateway

# 5. Start Web Frontend in development mode
npm run dev:web
```

---

## 3. Production Deployment Architecture (Planned)

```text
                  [ Cloud Load Balancer / Ingress (TLS Termination) ]
                                            │
                                            ▼
                  [ Kubernetes Cluster / Container Orchestration ]
                    ├── [ Ingress Controller / Traefik ]
                    ├── [ Pods: API Gateway ]
                    ├── [ Pods: Auth / Org Services ]
                    ├── [ Pods: Catalog / Inventory Services ]
                    ├── [ Pods: Invoicing / Payment Services ]
                    └── [ Pods: Accounting / Tax Services ]
                                            │
        +-----------------------------------+-----------------------------------+
        │                                   │                                   │
        ▼                                   ▼                                   ▼
[ Managed PostgreSQL ]             [ Managed Redis Cluster ]          [ Managed RabbitMQ ]
(e.g., AWS RDS Multi-AZ)           (e.g., AWS ElastiCache)            (e.g., CloudAMQP)
```

### 3.1. Production Container Principles
- Multi-stage Docker builds utilizing minimal base images (Alpine / Distroless).
- Non-root execution users (`node` / `appuser`).
- Read-only root filesystems where possible.
- Declarative Kubernetes manifests with Horizontal Pod Autoscaling (HPA) targeting CPU > 70% and memory > 75%.
- Centralized secrets management via HashiCorp Vault or AWS Secrets Manager.

