# Module 23 — Platform Admin Microservice (`@vyapaar/platform-admin`)

## 1. Overview & Security Boundary

The **Platform Admin Microservice** (`apps/api/services/platform-admin/`, Port `4023`) is the 23rd and final microservice in Vyapaar NextGEN. It provides SaaS platform governance while enforcing strict separation from tenant financial ledgers:
- Ordinary tenant roles (including `business_owner`) are rejected with `403 PLATFORM_ACCESS_REQUIRED`.
- 8 distinct platform roles map to 18 `platform.*` permissions (`platform-rbac.js`).
- Break-glass requests require separate approver identity (`SELF_APPROVAL_FORBIDDEN`), strict scope matching (`SCOPE_EXCEEDED`), and hard expiry (`BREAK_GLASS_EXPIRED`).
- Secret configurations (`isSecret: true`) always return `'********'` on read endpoints.

## 2. Database Schema
Migration: `apps/api/services/platform-admin/migrations/20261123000001-create-platform-admin-tables.cjs`
Tables: `platform_admin_profiles`, `organization_admin_actions`, `platform_feature_flags`, `platform_feature_flag_versions`, `platform_configurations`, `platform_configuration_versions`, `platform_support_cases`, `platform_support_notes`, `platform_break_glass_requests`, `platform_security_incidents`, `outbox_events`, `processed_events`.
