# Interview Prep: Security & Multi-Tenancy

- **Authentication**: JWT access tokens (`issuer: vyapaar.auth`, `audience: vyapaar.client`) + refresh token rotation with reuse detection in `@vyapaar/auth`.
- **Tenant Isolation**: `organizationContext` middleware requires `x-organization-id` and every query scopes by `organization_id`.
- **RBAC**: `@vyapaar/access-control` manages 161 granular permissions.
- **Platform Admin Boundary**: `@vyapaar/platform-admin` (`4023`) enforces `PLATFORM_*` roles and rejects ordinary tenant `business_owner` tokens (`403 PLATFORM_ACCESS_REQUIRED`), with dual-control Break-Glass requests and secret masking (`********`).
