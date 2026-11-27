# Interview Prep: Project Overview

**Vyapaar NextGEN** is a multi-tenant B2B SaaS platform for receivables management, GST invoicing, payment allocation, bank reconciliation, collections recovery, financial intelligence, reporting, workflow approvals, private file storage, SaaS subscriptions, and platform governance.

- **Architecture**: Monorepo (`npm` workspaces) with an Express API Gateway (`4000`), 20 active backend microservices (`4001`–`4023`), a React 18 + Vite 6 frontend (`5173`), and `@vyapaar/shared`.
- **Key Engineering Highlights**:
  - Zero IEEE-754 floating-point math for money (`BigInt` fixed-point arithmetic + `DECIMAL(18,2)`).
  - Transactional Outbox + CloudEvents v1.0 over RabbitMQ (`vyapaar.events.topic`) with `processed_events` idempotency.
  - Strict multi-tenant isolation (`x-organization-id`) and 161 granular RBAC permissions.
