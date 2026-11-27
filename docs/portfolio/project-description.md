# Vyapaar NextGEN — Project Description

## Resume Summary
Architected and built **Vyapaar NextGEN**, a multi-tenant B2B SaaS financial operations & accounts-receivable platform comprising **23 Node.js/Express microservices**, an **API Gateway**, a **React + Vite** frontend, **MySQL 8.x (Sequelize)**, **RabbitMQ**, and **Redis**.

## Key Engineering Highlights
- **Financial Integrity**: Exact `BigInt` fixed-point decimal arithmetic (`@vyapaar/shared/money`) and `DECIMAL(18, 2)` persistence with ISO currency precision (`INR`, `USD`, `JPY`, `KWD`).
- **Event-Driven Reliability**: Transactional Outbox (`outbox_events`) + idempotent event consumers (`processed_events`) over RabbitMQ topic exchange `vyapaar.events.topic`.
- **Security & Multi-Tenancy**: JWT + rotating refresh tokens, 103-permission deny-by-default RBAC (`access-control`), edge header sanitization, `helmet`, CORS, and `express-rate-limit`.
- **Premium UI/UX**: Ivory & Emerald (Light) and Midnight & Champagne Gold (Dark) theme system with zero-flash `localStorage` persistence.
