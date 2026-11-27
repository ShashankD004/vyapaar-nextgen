# Phase 25 — Production Readiness, Cloud Architecture & SaaS Launch Plan

## 1. Production Readiness Matrix

| Component | Status | Notes |
| :--- | :--- | :--- |
| API Gateway (`4000`) | **READY** | Helmet, CORS, rate limiting, Pino, Swagger UI, 20 active service proxies |
| Core Services (Auth, Orgs, Access Control, Customers, Products) | **READY** | RBAC (161 permissions), tenant isolation, unit/integration tests passing |
| Financial Services (Invoices, Payments, Credit Notes, Reconciliation) | **READY** | Exact BigInt decimal math, `DECIMAL(18,2)`, idempotent settlement |
| Operations & AI (Collections, Communications, Intelligence, Audit, Notifications) | **READY** | TRAI quiet hours, SHA-256 hash-chained audit, CloudEvents outbox |
| Modules 18–23 (Exports, Reporting, Workflow, File Storage, Subscriptions, Platform Admin) | **READY** | CWE-1236 defense, magic-byte validation, dual-control break-glass, RBAC isolation |
| MySQL 8.x Compatibility (Module 24) | **READY** | Verified live MySQL `8.0.45` + Sequelize `mysql2` (`SELECT 1+1` -> `2`) |
| CI/CD Pipeline (`.github/workflows/ci-cd.yml`) | **READY** | Automated test/build/audit + gated staging & production jobs |
| Cloud Infrastructure Provisioning | **AWAITING_APPROVAL** | No paid AWS resources provisioned without explicit user authorization |

---

## 2. Cloud Provider Evaluation (Primary: AWS `ap-south-1` Mumbai)

### Option A: AWS Production Architecture (Recommended for Scale)
- **Frontend**: S3 + CloudFront CDN + Route 53 + ACM TLS.
- **Compute**: Application Load Balancer (HTTPS 443) -> Private ECS Fargate services (only Gateway `4000` exposed behind ALB).
- **Database**: Amazon RDS for MySQL 8.x (Multi-AZ for Prod, Single-AZ for Staging), encrypted at rest (KMS), private subnet, least-privilege app user (never `root`).
- **Cache & Messaging**: ElastiCache for Redis + Amazon MQ for RabbitMQ (private subnet).
- **Object Storage**: Amazon S3 private bucket (`FILE_STORAGE_PROVIDER=s3`) with SSE-KMS and Block Public Access enabled.
- **Secrets & Observability**: AWS Secrets Manager + CloudWatch Logs & Alarms.

### Option B: Simpler Managed Container Option (AWS App Runner / DigitalOcean App Platform)
- Lower operational overhead for initial beta; single-region managed containers + managed MySQL + S3-compatible Spaces.

### Estimated Monthly Cost (Assumptions: Small Initial SaaS Launch, `ap-south-1`)
- **Development**: Local Docker Compose + local MySQL 8.0.45 (`\$0/mo`).
- **Staging**: 1x small RDS MySQL + minimal Fargate/Redis (~`\$65–\$110/mo`).
- **Production (Initial Beta)**: Multi-AZ RDS MySQL (`db.t4g.medium`), ALB, Fargate tasks, ElastiCache, Amazon MQ, S3/CloudFront (~`\$280–\$450/mo`).

---

## 3. Backup, Disaster Recovery & Rollback
- **RPO**: 5 minutes (RDS automated backups + binary log point-in-time recovery).
- **RTO**: 30 minutes (automated RDS restore + ECS task rollback to previous immutable image tag).
- **Rollback**: Re-point ECS service to prior versioned Docker image tag; run backward-compatible migrations only.
