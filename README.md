# Vyapaar NextGEN &mdash; Enterprise Microservices Platform

[![Module 10](https://img.shields.io/badge/Module%2010-Collections%20Active-emerald.svg)](#)
[![Node.js](https://img.shields.io/badge/Node.js-v24.20.0-green.svg)](https://nodejs.org)
[![Docker](https://img.shields.io/badge/Docker-v29.7.2-blue.svg)](https://www.docker.com)
[![License](https://img.shields.io/badge/License-Proprietary-slate.svg)](#)

Vyapaar NextGEN is an enterprise-grade, distributed, event-driven commerce and ERP management platform architected around 23 decoupled microservices.

---

## 1. Project Structure

```text
Vyapaar NextGEN/
├── apps/
│   ├── web/                     # React 18 + Vite 6 frontend application (Customers Portal, <Can>)
│   └── api/
│       ├── gateway/             # Express API Gateway (Port 4000: CORS, Helmet, Rate Limit, Proxies)
│       ├── services/
│       │   ├── auth/            # Auth Microservice (Port 4001: JWT, Refresh Rotation, Sessions)
│       │   ├── organizations/   # Organizations Microservice (Port 4002: Multi-Tenancy, RBAC, Invites)
│       │   ├── access-control/  # Access Control Microservice (Port 4003: RBAC, 49 Permissions, Cache)
│       │   ├── customers/       # Customers Microservice (Port 4004: Customer MDM, Contacts, Credit Policy)
│       │   ├── products/        # Products Microservice (Port 4005: Catalog, SKUs, Categories, Units, Tax, Price History)
│       │   ├── invoices/        # Invoices Microservice (Port 4006: B2B GST Invoices, Snapshots, Sequential INV-#, PDF)
│       │   ├── payments/        # Payments Microservice (Port 4007: Settlement, Allocations, Reversals, Refunds)
│       │   ├── reconciliation/  # Reconciliation Microservice (Port 4008: Statements, 5-Tier Matching, Exceptions)
│       │   └── collections/     # Collections Microservice (Port 4009: 6-Bucket Aging, Prioritization, Dunning Rules)
│       └── infrastructure/      # Shared backend infrastructure
├── packages/
│   └── shared/                  # Standard errors, logger, CloudEvents, validation
├── docs/                        # Complete architectural specifications
├── docker-compose.yml           # PostgreSQL 16/17, Redis 7, RabbitMQ 3.13, Customers & Products Services
├── package.json                 # Monorepo workspaces & root scripts
├── .env.example                 # Sanitized environment template
├── .gitignore                   # Git exclusion rules
└── README.md                    # Project documentation
```

---

## 2. Verified Development Environment

- **OS**: Windows with PowerShell
- **Node.js**: v24.20.0
- **npm**: v11.19.0
- **Docker Engine**: v29.7.2
- **Docker Compose**: v5.3.1
- **Docker Desktop**: Running with Linux containers

---

## 3. Quick Start Guide

### 3.1. Install Monorepo Dependencies
```powershell
npm install
```

### 3.2. Start Infrastructure Containers
Start PostgreSQL, Redis, and RabbitMQ in the background:
```powershell
npm run infra:up
```

Verify container status:
```powershell
docker compose ps
```

### 3.3. Run Database Migrations & Seeders
```powershell
# Migrate Auth Service
npm run migrate:auth

# Migrate Organizations Service
npm run migrate:organizations

# Migrate & Seed Access Control Service
npm run migrate:access-control
npm run seed:access-control

# Migrate Customers Service
npm run migrate:customers

# Migrate Invoices Service
npm run migrate:invoices

# Migrate Payments Service
npm run migrate:payments

# Migrate Reconciliation Service
npm run migrate:reconciliation

# Migrate Collections Service
npm run migrate:collections
```

### 3.4. Run Development Services
In separate terminal tabs:

**API Gateway (Port 4000):**
```powershell
npm run dev:gateway
```
*Health endpoint: http://localhost:4000/health*
*Swagger UI docs: http://localhost:4000/api/v1/docs*

**Auth Microservice (Port 4001):**
```powershell
npm run dev:auth
```
*Health endpoint: http://localhost:4001/health*
*Swagger UI docs: http://localhost:4001/api/v1/auth/docs*

**Organizations Microservice (Port 4002):**
```powershell
npm run dev:organizations
```
*Health endpoint: http://localhost:4002/health*
*Swagger UI docs: http://localhost:4002/api/v1/organizations/docs*

**Access Control Microservice (Port 4003):**
```powershell
npm run dev:access-control
```
*Health endpoint: http://localhost:4003/health*
*Swagger UI docs: http://localhost:4003/api/v1/access-control/docs*

**Customers Microservice (Port 4004):**
```powershell
npm run dev:customers
```
*Health endpoint: http://localhost:4004/health*
*Swagger UI docs: http://localhost:4004/api/v1/customers/docs*

**Products Microservice (Port 4005):**
```powershell
npm run dev:products
```
*Health endpoint: http://localhost:4005/health*
*OpenAPI spec: http://localhost:4005/docs/openapi.json*

**Invoices Microservice (Port 4006):**
```powershell
npm run dev:invoices
```
*Health endpoint: http://localhost:4006/health*
*OpenAPI spec: http://localhost:4006/docs/openapi.json*

**Payments Microservice (Port 4007):**
```powershell
npm run dev:payments
```
*Health endpoint: http://localhost:4007/health*
*OpenAPI spec: http://localhost:4007/api/v1/payments/docs/openapi.json*

**Reconciliation Microservice (Port 4008):**
```powershell
npm run dev:reconciliation
```
*Health endpoint: http://localhost:4008/health*
*OpenAPI spec: http://localhost:4008/api/v1/reconciliation/docs/openapi.json*

**Collections Microservice (Port 4009):**
```powershell
npm run dev:collections
```
*Health endpoint: http://localhost:4009/health*
*OpenAPI spec: http://localhost:4009/api/v1/collections/docs/openapi.json*

**Web Frontend (Port 5173):**
```powershell
npm run dev:web
```
*Collections Recovery Portal: http://localhost:5173/collections*
*Reconciliation Portal: http://localhost:5173/reconciliation*
*Payments Settlement Portal: http://localhost:5173/payments*
*Customer Management Portal: http://localhost:5173/customers*
*Product & Service Catalogue: http://localhost:5173/products*

### 3.5. Stop Infrastructure Containers
```powershell
npm run infra:down
```

---

## 4. Verification & Testing

```powershell
# Run static code analysis (ESLint)
npm run lint

# Run all automated test suites across all workspaces (253 tests)
npm run test

# Run production build across all workspaces
npm run build
```

---

## 5. Architectural Documentation

Comprehensive architectural design records are available in the [`docs/`](docs/) directory:

- [System Architecture](docs/architecture.md)
- [Service Responsibilities (23 Services)](docs/service-responsibilities.md)
- [Service Communication & Messaging](docs/service-communication.md)
- [Database & Storage Design](docs/database-design.md)
- [API Gateway Documentation](docs/api-documentation.md)
- [Event Catalog](docs/event-catalog.md)
- [Security Architecture](docs/security.md)
- [Testing Strategy](docs/testing.md)
- [Deployment Guide](docs/deployment.md)
- [Implementation Status](docs/implementation-status.md)
