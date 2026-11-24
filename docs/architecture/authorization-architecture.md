# Vyapaar NextGEN — Centralized Authorization Architecture

## 1. Overview
Vyapaar NextGEN implements a centralized, deny-by-default Role-Based Access Control (RBAC) architecture with granular capability permissions and strict tenant isolation.

---

## 2. Authorization Flow

```
[Client Request]
       │
       ▼
[API Gateway :4000] ─── Validates JWT & injects correlationId, forwards to Service
       │
       ▼
[Domain Microservice]
       │
       ├── 1. authenticate: Validates Bearer JWT signature, issuer, audience
       ├── 2. organizationContext: Extracts & validates X-Organization-Id
       ├── 3. requirePermission / requireRole:
       │        Queries Access Control Service / Local Authorization Engine
       │        (Cache lookup in Redis perms:{orgId}:{userId} -> Authoritative DB)
       └── 4. requireResourceOwnership:
                Enforces resource.organization_id === req.organizationId
```

---

## 3. Defense-in-Depth Security Invariants

### 1. Untrusted Client Claims
Clients can never grant themselves privileges by sending body or header parameters such as `role`, `isAdmin`, `isSuperAdmin`, or `permissions`. All effective capabilities are authoritatively computed on the server.

### 2. Strict Tenant Scoping
Every database query and permission calculation includes `organization_id`. Even if a user has `invoices.read` in Tenant A, an attempt to access an invoice belonging to Tenant B yields `404 Not Found` or `403 Forbidden`.

### 3. Last Business Owner Safeguard
An organization must always have at least one active `business_owner`. The system actively prevents revoking, demoting, or archiving the last active owner.

### 4. Privilege Escalation Prevention
Non-owner administrators cannot assign roles higher than their own level, nor can they grant `business_owner` status unless they already hold `roles.manage`.

### 5. Instant Cache Invalidation
Role assignments, revocations, and role permission updates instantly invalidate Redis cache keys matching `perms:{orgId}:{userId}`.
