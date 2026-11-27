# Phase 25.1 — Managed Cloud Hosting Evaluation & Private Beta Deployment Plan

## 1. Managed Hosting Comparison

| Feature / Criterion | Railway (Recommended) | Render (Alternative) | DigitalOcean App Platform |
| :--- | :--- | :--- | :--- |
| **Dockerfiles & Multi-Service** | Native monorepo Dockerfile builds | Native Dockerfile builds | Native Dockerfile builds |
| **Private Networking** | Built-in `*.railway.internal` | Built-in private network | Internal VPC routing |
| **Managed MySQL 8.x** | **Native MySQL 8 service** | No native managed MySQL (external required) | Managed MySQL available (extra cost) |
| **Managed Redis** | Native Redis service | Native Redis service | Managed Redis available |
| **RabbitMQ Support** | 1-click Docker template on private net | Custom Docker private service | Custom container |
| **Persistent Volumes** | Supported for private file storage | Supported (disks) | Limited for multi-app |
| **Temporary HTTPS URL** | `*.up.railway.app` (no domain needed) | `*.onrender.com` | `*.ondigitalocean.app` |
| **Estimated Beta Cost** | **~\$35–\$75 / month** (usage-based) | ~\$65–\$120 / month (per-service + external MySQL) | ~\$70–\$130 / month |

### Recommendation: **Railway**
Railway is recommended for the initial Private Beta because it natively supports **MySQL 8.x**, **Redis**, **private RabbitMQ**, **persistent volumes**, **internal private networking** (keeping all 20 backend services + databases off the public internet), and **zero-config temporary HTTPS URLs** until a custom domain is purchased.

---

## 2. Private Beta Architecture

```mermaid
flowchart LR
  User["Beta User (HTTPS)"] --> Web["React + Vite Frontend (*.up.railway.app)"]
  Web --> GW["API Gateway :4000 (Public HTTPS)"]
  GW -->|Private Internal Network| Core["Auth, Orgs, Access Control, Customers, Products"]
  GW -->|Private Internal Network| Fin["Invoices, Payments, Credit Notes, Reconciliation"]
  GW -->|Private Internal Network| Ops["Collections, Reporting, Workflow, File Storage, Subscriptions, Audit, Notifications, Platform Admin"]
  Core & Fin & Ops --> MySQL[("Managed MySQL 8.x (Private)")]
  Core & Fin & Ops --> Redis[("Managed Redis (Private)")]
  Core & Fin & Ops --> MQ[("RabbitMQ (Private)")]
```

---

## 3. Beta Service Scope & Readiness
- **Ready for Beta Deployment**:
  - Frontend (`@vyapaar/web`), API Gateway (`4000`), Auth (`4001`), Organizations (`4002`), Access Control (`4003`), Customers (`4004`), Products (`4005`), Invoices (`4006`), Payments (`4007`), Reconciliation (`4008`), Collections (`4009`), Audit (`4012`), Notifications (`4013`), Credit Notes (`4014`), Exports (`4015`), Reporting (`4017`), Workflow (`4020`), File Storage (`4021`), Subscriptions (`4022`), Platform Admin (`4023`).
- **Optional / Deferred for Initial Beta** (can be enabled later):
  - `analytics-service` (`4016`), `imports` (`4014` disabled in gateway), `communications` (`4010` — keep in mock provider mode so no real SMS/Email/WhatsApp is sent).

---

## 4. Private Beta Security & Database Plan
- **Invite-Only Beta**: Disable unrestricted public registration; onboard synthetic Karnataka test organizations (*Namma Industrial Supplies*, *Cauvery Components*).
- **No Real Payments / Communications**: Keep Communications in `mock` provider mode and Subscriptions in webhook-test mode.
- **Database**: Use least-privilege MySQL application user (never `root` in production), encrypted connections, automated daily backups, and non-destructive migrations.

---

## 5. Approval Gate (Required Before Any Provisioning)
No paid cloud resources, domains, or public deployments have been created. Explicit user approval is required before:
1. Creating a Railway project and entering billing details.
2. Provisioning managed MySQL 8.x, Redis, and RabbitMQ services.
3. Deploying the staging/beta environment to `*.up.railway.app`.
