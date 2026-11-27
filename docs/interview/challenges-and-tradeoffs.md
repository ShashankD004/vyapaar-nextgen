# Interview Prep: Challenges & Trade-Offs

1. **Zero-Dependency Formatters**: Implemented pure Node.js OOXML `.xlsx` (ZIP) and PDF 1.4 generators in Reporting/Exports instead of heavy native binaries, keeping builds fast and portable.
2. **Eventual Consistency vs Distributed Locks**: Chose Transactional Outbox + idempotent consumers over 2-phase commit (2PC) for resilience when downstream services or RabbitMQ restart.
3. **Scale Improvements**: At higher scale, split single MySQL instance into per-service RDS instances, add read replicas for Reporting, and move local file storage to S3 (`S3StorageAdapter`).
