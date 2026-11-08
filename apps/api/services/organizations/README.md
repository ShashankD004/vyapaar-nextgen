# Vyapaar NextGEN — Organizations Microservice

The **Organizations Microservice** (`@vyapaar/organizations`) manages multi-tenant organizations, membership lifecycle, role assignments, invitation workflows, and organization-level configuration for the Vyapaar NextGEN platform.

## Architecture & Responsibilities

- **Multi-Tenant Organization Management**: Creation, metadata maintenance, status lifecycle (active, suspended, archived).
- **Membership & Role-Based Access**: Multi-user membership mapping with tenant-scoped roles (`owner`, `admin`, `member`).
- **Owner Invariant Protection**: Ensures that the last remaining active owner in an organization can never be deleted, demoted, suspended, or removed.
- **Cryptographic Invitations**: Secure token-based invitation workflow with email dispatch/simulation, expiration, one-time acceptance, and strict email verification (authenticating identity must match invited email).
- **Organization Settings**: Per-tenant default currency, timezone, date format, fiscal year start, and notification preferences.
- **Transactional Outbox & Event-Driven Messaging**: Emits CloudEvents v1.0 specifications via PostgreSQL outbox table to RabbitMQ topic exchange `vyapaar.events.topic`.
- **Zero Cross-Database Coupling**: Verifies JWT access tokens issued by Auth Service via shared cryptographic contract; never performs direct database queries or joins against Auth Service tables.

## Data Model

1. **`organizations`**: Master organization directory, code, legal details, status, audit info.
2. **`organization_members`**: Organization-to-user mappings with role and membership status.
3. **`organization_invitations`**: Pending and historical invitations with hashed raw tokens.
4. **`organization_settings`**: Tenant configuration parameters.
5. **`outbox_events`**: Transactional outbox table guaranteeing reliable event dispatch.

## Endpoints

### Organizations
- `POST /api/v1/organizations` — Register a new organization (authenticated user becomes Owner).
- `GET /api/v1/organizations` — List all organizations where the caller is an active member.
- `GET /api/v1/organizations/:id` — Retrieve details and settings of a specific organization.
- `PATCH /api/v1/organizations/:id` — Update organization profile (Owner or Admin).
- `POST /api/v1/organizations/:id/suspend` — Suspend organization operations (Owner only).
- `POST /api/v1/organizations/:id/reactivate` — Reactivate suspended organization (Owner only).

### Settings
- `GET /api/v1/organizations/:id/settings` — Get organization settings (Members).
- `PATCH /api/v1/organizations/:id/settings` — Update organization settings (Owner or Admin).

### Members
- `GET /api/v1/organizations/:id/members` — List members (with status/role filter and pagination).
- `GET /api/v1/organizations/:id/members/me` — Retrieve caller's membership in this organization.
- `PATCH /api/v1/organizations/:id/members/:memberId/role` — Update member role (Protected by owner safeguard).
- `PATCH /api/v1/organizations/:id/members/:memberId/status` — Suspend/activate member (Protected by owner safeguard).
- `DELETE /api/v1/organizations/:id/members/:memberId` — Remove member from organization (Protected by owner safeguard).

### Invitations
- `POST /api/v1/organizations/:id/invitations` — Send organization invitation (Owner or Admin).
- `GET /api/v1/organizations/:id/invitations` — List invitations for organization.
- `POST /api/v1/invitations/accept` — Accept invitation using raw token (Caller email must match invited email).
- `DELETE /api/v1/organizations/:id/invitations/:invitationId` — Revoke pending invitation (Owner or Admin).

### System & Documentation
- `GET /health` — Service liveness and operational health check.
- `GET /api/v1/organizations/docs` — Interactive Swagger UI documentation.
- `GET /api/v1/organizations/docs/openapi.json` — OpenAPI 3.0 specification.

## Scripts

```bash
# Run unit & integration tests
npm run test --workspace=@vyapaar/organizations

# Run database migrations
npm run migrate --workspace=@vyapaar/organizations

# Roll back database migrations
npm run migrate:undo --workspace=@vyapaar/organizations

# Start service in development mode
npm run dev --workspace=@vyapaar/organizations
```

