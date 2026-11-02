# Vyapaar NextGEN &mdash; Enterprise Microservices Platform

[![Module 0](https://img.shields.io/badge/Module%200-Foundation%20Active-emerald.svg)](#)
[![Node.js](https://img.shields.io/badge/Node.js-v24.20.0-green.svg)](https://nodejs.org)
[![Docker](https://img.shields.io/badge/Docker-v29.7.2-blue.svg)](https://www.docker.com)
[![License](https://img.shields.io/badge/License-Proprietary-slate.svg)](#)

Vyapaar NextGEN is an enterprise-grade, distributed, event-driven commerce and ERP management platform architected around 23 decoupled microservices.

---

## 1. Project Structure

```text
Vyapaar NextGEN/
├── apps/
│   ├── web/                     # React 18 + Vite 6 frontend application
│   └── api/
│       ├── gateway/             # Express API Gateway (CORS, Helmet, /health)
│       ├── services/            # Microservices directory (Module 1+)
│       └── infrastructure/      # Shared backend infrastructure (Module 1+)
├── packages/
│   └── shared/                  # Standard errors, logger, CloudEvents, validation
├── docs/                        # Complete architectural specifications
├── docker-compose.yml           # PostgreSQL 16, Redis 7, RabbitMQ 3.13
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

### 3.3. Run Development Services
In separate terminal tabs:

**API Gateway (Port 4000):**
```powershell
npm run dev:gateway
```
*Health endpoint available at: http://localhost:4000/health*

**Web Frontend (Port 5173):**
```powershell
npm run dev:web
```
*Welcome dashboard available at: http://localhost:5173*

### 3.4. Stop Infrastructure Containers
```powershell
npm run infra:down
```

---

## 4. Verification & Testing

```powershell
# Run static code analysis
npm run lint

# Run all unit and integration test suites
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

---

## 6. Implementation Scope

> **IMPORTANT**:
> Only **Module 0 (Project Foundation)** is currently implemented.
> Business domain services (Auth, Organizations, Customers, Invoicing, Payments, Inventory, etc.) and domain database tables will be built sequentially in Modules 1 through 10 upon user approval.

