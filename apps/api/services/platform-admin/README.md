# Vyapaar NextGEN — Platform Admin Service (`@vyapaar/platform-admin`)

Port: `4023` | Routes: `/api/v1/platform-admin/*`, `/api/v1/admin/*`

## Responsibilities
- Platform administrator RBAC (`PLATFORM_SUPER_ADMIN`, `PLATFORM_ADMIN`, `PLATFORM_OPERATIONS`, `PLATFORM_SUPPORT`, `PLATFORM_SECURITY_ADMIN`, `PLATFORM_BILLING_ADMIN`, `PLATFORM_AUDITOR`, `PLATFORM_READ_ONLY`) strictly isolated from tenant roles.
- Organization suspension & reactivation via Organizations Service APIs with mandatory reason and audit trail.
- Versioned feature flags with deterministic rollout and version rollback.
- Secret-masked platform configuration with version history.
- Live operational health aggregation across microservices (`HEALTHY`, `DEGRADED`, `UNKNOWN`).
- Dual-control Break-Glass support workflow with mandatory scope, expiry enforcement, and revocation.
- Support case management and security incident tracking.

## Local Verification
```powershell
npm run migrate:platform-admin
npm test --workspace=@vyapaar/platform-admin
```
