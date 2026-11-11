# Vyapaar NextGEN — Access Control Microservice

The **Access Control Microservice** (`@vyapaar/access-control`) provides enterprise-grade Role-Based Access Control (RBAC), fine-grained permission resolution, dynamic authorization checks, and multi-tenant security enforcement for the Vyapaar NextGEN platform.

## Architecture & Responsibilities

- **Granular Permission Catalogue**: Authoritative registry of 32 distinct system permissions spanning Customers, Invoices, Payments, Reconciliation, Collections, Reports, Members, Roles, and Settings.
- **System Role Templates**: Seeded, immutable role profiles (`business_owner`, `admin`, `finance_manager`, `accountant`, `collections_agent`, `viewer`) serving as defaults across all tenants.
- **Custom Tenant Roles**: Allows tenant administrators to compose bespoke custom roles with custom permission subsets.
- **Immutability & Owner Invariant Safeguards**:
  - System and protected roles cannot be edited, modified, permission-replaced, or archived (`403 Forbidden`).
  - The last remaining active `business_owner` in an organization can never have their role revoked (`403 Forbidden`).
  - Privilege escalation prevention: assigning the `business_owner` role requires the caller to hold `roles.manage` or be an owner.
- **High-Performance Authorization Engine**:
  - `getEffectivePermissions(userId, orgId)` combines permissions across multiple active role assignments.
  - Contextual access evaluation (`hasPermission`, `hasAnyPermission`, `hasAllPermissions`, and resource-owner bypass).
- **Two-Tier Distributed Caching**:
  - Redis cache keys `perms:{organizationId}:{userId}` with configurable TTL (default 300s).
  - Graceful in-memory map fallback when Redis is offline in dev or test environments.
  - Event-driven cache invalidation on role permission updates, assignment revocations, and organization suspension.
- **Transactional Outbox & Auditing**:
  - Records security audit trails for role modifications and assignments.
  - Dispatches CloudEvents v1.0 specifications via outbox to RabbitMQ topic exchange `vyapaar.events.topic`.

## Database Schema

1. **`permissions`**: Master permission catalogue with unique `permission_key`, module, action, and resource type.
2. **`roles`**: System roles (`organization_id = null`, `is_system = true`) and tenant custom roles.
3. **`role_permissions`**: Many-to-many junction mapping roles to assigned permissions.
4. **`user_role_assignments`**: Active and revoked tenant member role bindings.
5. **`outbox_events`**: Transactional outbox table guaranteeing reliable audit and event dispatch.

## Endpoints

### Permissions
- `GET /api/v1/access-control/permissions` — List all 32 granular system permissions (`roles.read`).

### Roles
- `GET /api/v1/access-control/roles` — List system and custom roles available in organization context (`roles.read`).
- `GET /api/v1/access-control/roles/:roleId` — Get role details and mapped permissions (`roles.read`).
- `POST /api/v1/access-control/roles` — Create a custom tenant role with permissions (`roles.create`).
- `PATCH /api/v1/access-control/roles/:roleId` — Update custom role name and description (`roles.update`).
- `PUT /api/v1/access-control/roles/:roleId/permissions` — Replace custom role permission set (`roles.update`).
- `DELETE /api/v1/access-control/roles/:roleId` — Archive custom role (`roles.delete`).

### Assignments
- `POST /api/v1/access-control/assignments` — Assign role to user in organization (`roles.assign`).
- `DELETE /api/v1/access-control/assignments/:assignmentId` — Revoke role assignment (`roles.assign`).
- `GET /api/v1/access-control/assignments/user/:userId` — List assigned roles for a user (`roles.read`).

### Dynamic Authorization
- `GET /api/v1/access-control/me/permissions` — Return effective permissions and assigned roles for current authenticated user.
- `POST /api/v1/access-control/authorize` — Dynamically evaluate single (`permission`) or multiple (`permissions`) requirements.

### System & Documentation
- `GET /health` — Service liveness and operational health check.
- `GET /api/v1/access-control/docs` — Interactive Swagger UI documentation.
- `GET /api/v1/access-control/docs/openapi.json` — Raw OpenAPI 3.0 specification.

## Development Scripts

```bash
# Run isolated unit & integration test suite (Vitest + SQLite in-memory)
npm run test --workspace=@vyapaar/access-control

# Run database migrations (PostgreSQL)
npm run migrate:access-control

# Seed permissions and system role templates
npm run seed:access-control

# Start development server on port 4003
npm run dev:access-control
```
