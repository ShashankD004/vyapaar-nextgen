# Vyapaar NextGEN — Module 15: Access Control Service Hardening

## Overview
Module 15 enhances and hardens the existing **Access Control Microservice** (`apps/api/services/access-control/`, Port 4003) into a centralized, resilient authorization system for the entire Vyapaar NextGEN platform.

---

## 1. Architectural Principles & Hardening Highlights
- **Clear Separation of Concerns**:
  - Verification of user identity remains strictly within **Auth Service (Module 2)**.
  - Multi-tenant organization metadata and workspace bounds are governed by **Organizations Service (Module 3)**.
  - **Access Control Service (Modules 4 & 15)** is authoritative for roles, permission catalogue, role-permission mappings, user-role assignments, and effective permission calculation.
  - Domain services independently enforce tenant boundaries and granular authorization on their respective endpoints.
- **Strict Multi-Tenancy**:
  - Roles, user assignments, and effective permissions are calculated strictly within the active tenant context (`X-Organization-Id`).
  - Roles in Organization A never confer permissions or access in Organization B.
- **Super Admin Boundary Safeguard**:
  - `super_admin` is a protected platform role with permissions for infrastructure management, audit verification, and cross-tenant telemetry.
  - Super Admin is explicitly bounded from modifying or reading tenant financial ledger entries (e.g. invoices, payments, settlement allocations) without explicit delegated tenant authority.
- **Last Active Owner Invariant**:
  - System enforces that the last remaining active `business_owner` in an organization cannot be revoked, demoted, or stripped of authority, preventing accidental tenant lockout.
- **Two-Tier Permission Caching & Invalidation**:
  - Redis cache stores effective permissions per user per organization (`perms:{organizationId}:{userId}`).
  - In-memory fallback allows operation when Redis is unavailable.
  - Invalidation fires instantly on role assignment, role revocation, role bulk synchronization, and role permission alteration.
- **Permission Normalization**:
  - Reconciles dot-separated (`invoices.issue`) and colon-separated (`invoices:issue`) conventions seamlessly via `normalizePermissionKey`.
- **Resource-Level Authorization**:
  - `hasResourceAccess(userId, organizationId, resource, options)` enforces multi-tenant boundary checks (`resource.organization_id === organizationId`), record status rules, and required permission validation.

---

## 2. Master Permission Catalogue (103 Granular Permissions)
The central permission catalogue covers:
1. `dashboard` (`dashboard.read`)
2. `customers` (`read`, `create`, `update`, `archive`, `export`)
3. `products` (`read`, `create`, `update`, `archive`, `restore`, `export`, `price.read`, `price.update`, `cost.read`, `cost.update`, `categories.read`, `categories.manage`, `units.read`, `units.manage`, `tax.read`, `tax.manage`, `duplicates.check`, `activity.read`)
4. `invoices` (`read`, `create`, `update`, `issue`, `void`, `update_draft`, `delete_draft`, `export`, `manage_numbering`)
5. `payments` (`read`, `create`, `record`, `allocate`, `reverse`, `refund`, `export`, `view_customer_history`)
6. `reconciliation` (`read`, `create`, `approve`, `bank_accounts.manage`, `statements.upload`, `statements.process`, `matches.view`, `matches.create`, `matches.approve`, `matches.reverse`, `exceptions.manage`, `sessions.complete`, `sessions.approve`, `reports.export`)
7. `collections` (`read`, `assign`, `manage_promises`, `cases.create`, `cases.update`, `cases.assign`, `cases.close`, `tasks.create`, `tasks.update`, `promises.create`, `promises.manage`, `disputes.create`, `disputes.manage`, `rules.manage`, `reports.view`, `reports.export`)
8. `communications` (`read`, `send`, `manage`, `templates.read`, `templates.manage`, `preferences.read`, `preferences.manage`)
9. `intelligence` (`read`, `copilot`, `recommendations.manage`, `forecasts.manage`)
10. `audit` (`read`, `export`, `verify`)
11. `notifications` (`read`, `manage`, `preferences.read`, `preferences.manage`)
12. `organization` (`settings.read`, `settings.update`, `members.read`, `members.invite`, `members.remove`)
13. `roles` (`read`, `create`, `update`, `delete`, `assign`, `manage`)
14. `reports` (`read`, `export`)
15. `platform` (`platform.manage`)

---

## 3. Standard Roles Matrix

| Role | System Key | Description | Scope & Permissions |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `super_admin` | Platform infrastructure & tenant telemetry | `platform.manage`, `audit.read`, `audit.verify`, `roles.read`, `members.read` |
| **Business Owner** | `business_owner` | Complete tenant operational & governance authority | 102 tenant permissions (all except `platform.manage`) |
| **Admin** | `admin` | Tenant administration, team onboarding & operations | Comprehensive tenant permissions |
| **Finance Manager**| `finance_manager` | Billing, payment reconciliation, and debt recovery | Operations across invoices, payments, reconciliation, collections |
| **Accountant** | `accountant` | Day-to-day invoicing, payment logging, reconciliation | Daily ledger operations, statement matching |
| **Collections Agent** | `collections_agent` | Debtor recovery, promise tracking, follow-ups | Customer contact, collections workflows, promises |
| **Viewer** | `viewer` | Read-only visibility across authorized business records | Non-mutating read access |

---

## 4. API Endpoints
- `GET /api/v1/access-control/roles` — List available system and custom roles
- `GET /api/v1/access-control/roles/:roleId` — Get role details and mapped permissions
- `POST /api/v1/access-control/roles` — Create organization custom role
- `PATCH /api/v1/access-control/roles/:roleId` — Update custom role metadata
- `PUT /api/v1/access-control/roles/:roleId/permissions` — Replace custom role permissions
- `POST /api/v1/access-control/roles/:roleId/permissions` — Alias for permission update
- `DELETE /api/v1/access-control/roles/:roleId` — Soft-archive custom role
- `GET /api/v1/access-control/permissions` — Retrieve master permission catalogue
- `GET /api/v1/access-control/me/permissions` — Effective permissions array for current user in active org
- `GET /api/v1/access-control/me/effective-access` — Comprehensive breakdown of user roles, permissions, and status
- `GET /api/v1/access-control/users/:userId/roles` — List active role assignments for target user
- `PUT /api/v1/access-control/users/:userId/roles` — Bulk synchronize roles for target user
- `POST /api/v1/access-control/assignments` — Assign role to user
- `DELETE /api/v1/access-control/assignments/:id` — Revoke role assignment
- `GET /api/v1/access-control/assignments/members` — List all members and assigned roles in organization
- `POST /api/v1/access-control/authorize` — Real-time direct permission evaluation endpoint

---

## 5. Verification & Test Results
- **39 / 39 automated Vitest tests passing** in `@vyapaar/access-control`.
- **5 / 5 React Testing Library tests passing** in `@vyapaar/web`.
- Zero regressions across Gateway and monorepo workspaces.
