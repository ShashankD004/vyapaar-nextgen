# API Gateway & Microservices Documentation

## 1. Overview & General Conventions

The Vyapaar NextGEN API Gateway (`apps/api/gateway`) serves as the central reverse proxy and policy enforcement point for all external client traffic.

- **Base URL (Local Development)**: `http://localhost:4000`
- **Supported Content-Type**: `application/json`
- **Security Headers**: Enforced via Helmet (HSTS, CSP, X-Content-Type-Options, Frameguard)
- **CORS Configuration**: Restricted to verified frontend origins via `CORS_ORIGIN` allowlist
- **Tracing Header**: `x-correlation-id` returned on every response
- **Rate Limiting**: Sliding window rate limits enforced (default 100 req/min per IP)
- **Interactive Documentation**: Available at `/api/v1/docs` (Gateway) and `/api/v1/auth/docs` (Auth Service)

---

## 2. Gateway System Endpoints

### 2.1. Liveness Health Check
- **Method**: `GET`
- **Path**: `/health`
- **Response**: `200 OK`
```json
{
  "status": "ok",
  "service": "api-gateway",
  "version": "0.1.0",
  "timestamp": "2026-11-03T10:00:00.000Z",
  "uptimeSeconds": 142,
  "nodeVersion": "v24.20.0",
  "memory": {
    "heapUsedMb": 28.45,
    "heapTotalMb": 34.22,
    "rssMb": 68.12
  }
}
```

### 2.2. Readiness Probe
- **Method**: `GET`
- **Path**: `/ready`
- **Response**: `200 OK`

### 2.3. API v1 Service Directory
- **Method**: `GET`
- **Path**: `/api/v1`
- **Response Code**: `200 OK`
```json
{
  "name": "Vyapaar NextGEN API",
  "version": "v1",
  "status": "operational",
  "documentation": "/api/v1/docs",
  "correlationId": "8f43-41bb-92ac-7928d3ef04f2",
  "activeServicesCount": 1,
  "services": [
    {
      "name": "auth-service",
      "prefix": "/api/v1/auth"
    }
  ],
  "note": "Module 2: API Gateway active with Auth Service registered."
}
```

---

## 3. Authentication Endpoints (`/api/v1/auth/*`)

All authentication requests are routed by the Gateway to `auth-service` (`http://localhost:4001`).

### 3.1. User Registration
Registers a new user account with hashed password and triggers verification token.
- **Method**: `POST`
- **Path**: `/api/v1/auth/register`
- **Request Body**:
```json
{
  "firstName": "Ada",
  "lastName": "Lovelace",
  "email": "ada@example.com",
  "password": "StrongPassword123!",
  "phoneNumber": "+919876543210"
}
```
- **Response Code**: `201 Created`
```json
{
  "success": true,
  "message": "User registered successfully. Please verify your email address.",
  "data": {
    "user": {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "firstName": "Ada",
      "lastName": "Lovelace",
      "email": "ada@example.com",
      "status": "pending_verification",
      "isEmailVerified": false
    }
  }
}
```

### 3.2. Email Verification
Verifies account onboarding with a single-use verification token.
- **Method**: `POST`
- **Path**: `/api/v1/auth/verify-email`
- **Request Body**:
```json
{
  "token": "64_char_hex_verification_token"
}
```
- **Response Code**: `200 OK`

### 3.3. User Login
Authenticates credentials and returns a short-lived access JWT and opaque refresh token.
- **Method**: `POST`
- **Path**: `/api/v1/auth/login`
- **Request Body**:
```json
{
  "email": "ada@example.com",
  "password": "StrongPassword123!"
}
```
- **Response Code**: `200 OK`
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "7e2a9b...",
    "tokenType": "Bearer",
    "expiresIn": 900,
    "user": {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "firstName": "Ada",
      "lastName": "Lovelace",
      "email": "ada@example.com",
      "status": "active"
    }
  }
}
```

### 3.4. Refresh Token Rotation
Exchanges a single-use refresh token for a newly rotated access and refresh token pair.
- **Method**: `POST`
- **Path**: `/api/v1/auth/refresh`
- **Request Body**:
```json
{
  "refreshToken": "7e2a9b..."
}
```
- **Response Code**: `200 OK`

### 3.5. Logout (Single Session)
Revokes the presented refresh token session.
- **Method**: `POST`
- **Path**: `/api/v1/auth/logout`
- **Request Body**:
```json
{
  "refreshToken": "7e2a9b..."
}
```
- **Response Code**: `200 OK`

### 3.6. Logout All (All Sessions)
Revokes all active refresh token sessions for the authenticated user across all devices.
- **Method**: `POST`
- **Path**: `/api/v1/auth/logout-all`
- **Headers**: `Authorization: Bearer <accessToken>`
- **Response Code**: `200 OK`

### 3.7. Current User Profile
Retrieves sanitized profile details for the authenticated user.
- **Method**: `GET`
- **Path**: `/api/v1/auth/me`
- **Headers**: `Authorization: Bearer <accessToken>`
- **Response Code**: `200 OK`
```json
{
  "success": true,
  "message": "User profile retrieved",
  "data": {
    "user": {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "firstName": "Ada",
      "lastName": "Lovelace",
      "email": "ada@example.com",
      "status": "active",
      "isEmailVerified": true
    }
  }
}
```

### 3.8. Forgot Password
Initiates a password reset email without revealing whether the email exists.
- **Method**: `POST`
- **Path**: `/api/v1/auth/forgot-password`
- **Request Body**:
```json
{
  "email": "ada@example.com"
}
```
- **Response Code**: `200 OK`

### 3.9. Reset Password
Sets a new password using a valid reset token and automatically revokes all existing sessions.
- **Method**: `POST`
- **Path**: `/api/v1/auth/reset-password`
- **Request Body**:
```json
{
  "token": "64_char_hex_reset_token",
  "newPassword": "NewStrongPassword456!"
}
```
- **Response Code**: `200 OK`

---

## 4. Organizations Microservice Endpoints (Module 3)

### 4.1. Register Organization
Creates a new organization tenant, sets initial configuration, and assigns the authenticated user as Owner.
- **Method**: `POST`
- **Path**: `/api/v1/organizations`
- **Headers**: `Authorization: Bearer <jwt>`
- **Request Body**:
```json
{
  "name": "Apex Global Logistics",
  "legal_name": "Apex Global Logistics Private Limited",
  "organization_code": "apex-global",
  "business_email": "finance@apexglobal.example.com",
  "business_phone": "+919876543210",
  "website": "https://apexglobal.example.com",
  "gstin": "29ABCDE1234F1Z5",
  "country": "IN",
  "settings": {
    "default_currency": "INR",
    "timezone": "Asia/Kolkata",
    "date_format": "DD/MM/YYYY"
  }
}
```
- **Response Code**: `201 Created`

### 4.2. List User Organizations
Returns all organizations where the caller is an active member with tenant isolation.
- **Method**: `GET`
- **Path**: `/api/v1/organizations`
- **Headers**: `Authorization: Bearer <jwt>`
- **Response Code**: `200 OK`

### 4.3. Get Organization Profile
Retrieves organization profile and configuration settings.
- **Method**: `GET`
- **Path**: `/api/v1/organizations/:id`
- **Headers**: `Authorization: Bearer <jwt>`
- **Response Code**: `200 OK`

### 4.4. Update Organization Profile
Restricted to Owners and Admins.
- **Method**: `PATCH`
- **Path**: `/api/v1/organizations/:id`
- **Headers**: `Authorization: Bearer <jwt>`
- **Response Code**: `200 OK`

### 4.5. Suspend Organization
Restricted to Owners. Immediately blocks tenant operations for non-owners.
- **Method**: `POST`
- **Path**: `/api/v1/organizations/:id/suspend`
- **Headers**: `Authorization: Bearer <jwt>`
- **Response Code**: `200 OK`

### 4.6. Reactivate Organization
Restricted to Owners. Restores operational status.
- **Method**: `POST`
- **Path**: `/api/v1/organizations/:id/reactivate`
- **Headers**: `Authorization: Bearer <jwt>`
- **Response Code**: `200 OK`

### 4.7. Get Organization Settings
View tenant operational settings.
- **Method**: `GET`
- **Path**: `/api/v1/organizations/:id/settings`
- **Headers**: `Authorization: Bearer <jwt>`
- **Response Code**: `200 OK`

### 4.8. Update Organization Settings
Restricted to Owners and Admins.
- **Method**: `PATCH`
- **Path**: `/api/v1/organizations/:id/settings`
- **Headers**: `Authorization: Bearer <jwt>`
- **Response Code**: `200 OK`

### 4.9. List Members
Lists all members in the organization.
- **Method**: `GET`
- **Path**: `/api/v1/organizations/:id/members`
- **Headers**: `Authorization: Bearer <jwt>`
- **Response Code**: `200 OK`

### 4.10. Get Current User Membership
Retrieves caller's membership details in the specified organization.
- **Method**: `GET`
- **Path**: `/api/v1/organizations/:id/members/me`
- **Headers**: `Authorization: Bearer <jwt>`
- **Response Code**: `200 OK`

### 4.11. Update Member Role
Promote or demote members. Protected by Owner Invariant Safeguard.
- **Method**: `PATCH`
- **Path**: `/api/v1/organizations/:id/members/:memberId/role`
- **Headers**: `Authorization: Bearer <jwt>`
- **Request Body**: `{ "role": "admin" }`
- **Response Code**: `200 OK`

### 4.12. Update Member Status
Suspend or activate member. Protected by Owner Invariant Safeguard.
- **Method**: `PATCH`
- **Path**: `/api/v1/organizations/:id/members/:memberId/status`
- **Headers**: `Authorization: Bearer <jwt>`
- **Request Body**: `{ "status": "suspended" }`
- **Response Code**: `200 OK`

### 4.13. Remove Member
Remove member from organization. Protected by Owner Invariant Safeguard.
- **Method**: `DELETE`
- **Path**: `/api/v1/organizations/:id/members/:memberId`
- **Headers**: `Authorization: Bearer <jwt>`
- **Response Code**: `200 OK`

### 4.14. Create Invitation
Invites a user by email to join the organization with a designated role.
- **Method**: `POST`
- **Path**: `/api/v1/organizations/:id/invitations`
- **Headers**: `Authorization: Bearer <jwt>`
- **Request Body**: `{ "email": "finance@partner.example.com", "role": "admin" }`
- **Response Code**: `201 Created`

### 4.15. List Invitations
Lists organization invitations.
- **Method**: `GET`
- **Path**: `/api/v1/organizations/:id/invitations`
- **Headers**: `Authorization: Bearer <jwt>`
- **Response Code**: `200 OK`

### 4.16. Accept Invitation
Consumes invitation token. Authenticated caller email MUST match the invited email.
- **Method**: `POST`
- **Path**: `/api/v1/invitations/accept`
- **Headers**: `Authorization: Bearer <jwt>`
- **Request Body**: `{ "token": "<raw_invitation_token>" }`
- **Response Code**: `200 OK`

### 4.17. Revoke Invitation
Revokes a pending invitation.
- **Method**: `DELETE`
- **Path**: `/api/v1/organizations/:id/invitations/:invitationId`
- **Headers**: `Authorization: Bearer <jwt>`
- **Response Code**: `200 OK`

---

## 5. Access Control Microservice Endpoints (`/api/v1/access-control`)

### 5.1. List Granular Permissions
Lists all 32 granular system permissions in the catalogue.
- **Method**: `GET`
- **Path**: `/api/v1/access-control/permissions`
- **Headers**: `Authorization: Bearer <jwt>`, `X-Organization-Id: <org_uuid>`
- **Required Permission**: `roles.read`
- **Response Code**: `200 OK`

### 5.2. List Roles
Lists system role templates and tenant-scoped custom roles.
- **Method**: `GET`
- **Path**: `/api/v1/access-control/roles?type=system|custom`
- **Headers**: `Authorization: Bearer <jwt>`, `X-Organization-Id: <org_uuid>`
- **Required Permission**: `roles.read`
- **Response Code**: `200 OK`

### 5.3. Get Role Details
Retrieves details and mapped permissions for a specific role.
- **Method**: `GET`
- **Path**: `/api/v1/access-control/roles/:roleId`
- **Headers**: `Authorization: Bearer <jwt>`, `X-Organization-Id: <org_uuid>`
- **Required Permission**: `roles.read`
- **Response Code**: `200 OK`

### 5.4. Create Custom Role
Creates a custom role scoped to the tenant organization.
- **Method**: `POST`
- **Path**: `/api/v1/access-control/roles`
- **Headers**: `Authorization: Bearer <jwt>`, `X-Organization-Id: <org_uuid>`
- **Required Permission**: `roles.create`
- **Request Body**:
```json
{
  "name": "Billing Auditor",
  "description": "Audits billing invoices and payment allocations",
  "permissions": ["invoices.read", "payments.read", "reports.read"]
}
```
- **Response Code**: `201 Created`

### 5.5. Update Custom Role
Updates display name and description of custom role.
- **Method**: `PATCH`
- **Path**: `/api/v1/access-control/roles/:roleId`
- **Headers**: `Authorization: Bearer <jwt>`, `X-Organization-Id: <org_uuid>`
- **Required Permission**: `roles.update`
- **Response Code**: `200 OK`

### 5.6. Replace Custom Role Permissions
Atomically replaces the assigned permission set of a custom role.
- **Method**: `PUT`
- **Path**: `/api/v1/access-control/roles/:roleId/permissions`
- **Headers**: `Authorization: Bearer <jwt>`, `X-Organization-Id: <org_uuid>`
- **Required Permission**: `roles.update`
- **Request Body**:
```json
{
  "permissions": ["invoices.read", "invoices.create", "payments.read"]
}
```
- **Response Code**: `200 OK`

### 5.7. Archive Custom Role
Archives a custom role.
- **Method**: `DELETE`
- **Path**: `/api/v1/access-control/roles/:roleId`
- **Headers**: `Authorization: Bearer <jwt>`, `X-Organization-Id: <org_uuid>`
- **Required Permission**: `roles.delete`
- **Response Code**: `200 OK`

### 5.8. Assign Role to User
Assigns an active role to an organization member.
- **Method**: `POST`
- **Path**: `/api/v1/access-control/assignments`
- **Headers**: `Authorization: Bearer <jwt>`, `X-Organization-Id: <org_uuid>`
- **Required Permission**: `roles.assign`
- **Request Body**:
```json
{
  "userId": "11111111-2222-3333-4444-555555555555",
  "roleId": "22222222-3333-4444-5555-666666666666"
}
```
- **Response Code**: `201 Created`

### 5.9. Revoke Role Assignment
Revokes an existing role assignment. Protected by owner invariant safeguard.
- **Method**: `DELETE`
- **Path**: `/api/v1/access-control/assignments/:assignmentId`
- **Headers**: `Authorization: Bearer <jwt>`, `X-Organization-Id: <org_uuid>`
- **Required Permission**: `roles.assign`
- **Response Code**: `200 OK`

### 5.10. List User Roles
Lists active role assignments for a member.
- **Method**: `GET`
- **Path**: `/api/v1/access-control/assignments/user/:userId`
- **Headers**: `Authorization: Bearer <jwt>`, `X-Organization-Id: <org_uuid>`
- **Required Permission**: `roles.read`
- **Response Code**: `200 OK`

### 5.11. Current User Permissions
Returns effective permissions and assigned roles for current authenticated user.
- **Method**: `GET`
- **Path**: `/api/v1/access-control/me/permissions`
- **Headers**: `Authorization: Bearer <jwt>`, `X-Organization-Id: <org_uuid>`
- **Response Code**: `200 OK`

### 5.12. Dynamic Permission Evaluation
Dynamically evaluates permission requirements for caller in active organization.
- **Method**: `POST`
- **Path**: `/api/v1/access-control/authorize`
- **Headers**: `Authorization: Bearer <jwt>`, `X-Organization-Id: <org_uuid>`
- **Request Body**:
```json
{
  "permissions": ["invoices.read", "payments.record"],
  "mode": "all"
}
```
- **Response Code**: `200 OK`

---

## 6. Customers Microservice Endpoints (`/api/v1/customers`)

All routes require `Authorization: Bearer <jwt>`, valid `X-Organization-Id: <org_uuid>`, and deny-by-default RBAC permissions:
- `GET /api/v1/customers/stats/dashboard` (`customers.read`) — Real-time dashboard counts
- `POST /api/v1/customers/duplicates/check` (`customers.read`) — Explainable duplicate match check
- `POST /api/v1/customers/bulk` (`customers.create`) — Idempotent bulk customer creation (max 100 rows, `Idempotency-Key` header)
- `GET /api/v1/customers` (`customers.read`) — Search (`search`), filter (`status`, `customerType`, `category`, `industry`, `hasGstin`, `tagId`, `createdFrom`, `createdTo`), sort (`sortBy`, `sortOrder`), paginate (`page`, `limit`)
- `POST /api/v1/customers` (`customers.create`) — Create customer + optional embedded contacts & addresses
- `GET /api/v1/customers/:id` (`customers.read`) — Customer master detail + contacts + addresses + tags + notes + recent activity
- `PATCH / PUT /api/v1/customers/:id` (`customers.update`) — Update customer profile (preserves customer code)
- `DELETE / POST /api/v1/customers/:id(/archive)` (`customers.archive`) — Soft-archive customer
- `POST /api/v1/customers/:id/restore` (`customers.update`) — Restore archived customer
- `GET / PATCH / PUT /api/v1/customers/:id/credit-terms` (`customers.read` / `customers.update`) — Credit limit, payment terms, currency, credit status
- `GET / POST /api/v1/customers/:id/notes` (`customers.read` / `customers.update`) — View or add historical notes
- `GET /api/v1/customers/:id/activity` (`customers.read`) — Paginated audit timeline
- `GET / POST / PATCH / PUT / DELETE /api/v1/customers/:customerId/contacts(/*)` — Contact CRUD + `/primary` designation
- `GET / POST / PATCH / PUT / DELETE /api/v1/customers/:customerId/addresses(/*)` — Address CRUD + `/default` designation
- `GET / POST / PATCH / PUT / DELETE /api/v1/customers/tags(/:tagId)` & `POST / DELETE /api/v1/customers/:customerId/tags(/:tagId)` — Master tags & assignments

---

## 7. Products Microservice Endpoints (`/api/v1/products`)

All routes require `Authorization: Bearer <jwt>`, valid `X-Organization-Id: <org_uuid>`, and deny-by-default `products.*` RBAC permissions:
- `GET /api/v1/products/stats` (`products.read`) — Real-time catalog counts (active, archived, goods, services, categories)
- `GET | POST /api/v1/products/duplicates` (`products.duplicates.check`) — Check SKU, normalized name, and HSN/SAC duplicates
- `POST /api/v1/products/bulk` (`products.create`) — Idempotent bulk creation (max 100 items, SKU skip deduplication)
- `GET | POST /api/v1/products` (`products.read` / `products.create`) — List/search/filter/sort/paginate or create catalog items
- `GET | PATCH /api/v1/products/:id` (`products.read` / `products.update`) — Detail view or update (`sellingPrice` requires `products.price.update`; `purchaseCost` gated by `products.cost.read` & `products.cost.update`)
- `POST /api/v1/products/:id/archive` (`products.archive`) & `POST /api/v1/products/:id/restore` (`products.restore`) — Safe archival & restoration
- `GET /api/v1/products/:id/price-history` (`products.price.read`) — Chronological pricing audit log
- `GET /api/v1/products/:id/activity` (`products.activity.read`) — Catalog activity timeline
- `GET | POST | PATCH | DELETE /api/v1/products/categories(/:categoryId)` (`products.categories.read` / `products.categories.manage`) — Hierarchical category management
- `GET | POST /api/v1/products/units` (`products.units.read` / `products.units.manage`) — 13 system UOMs + custom org UOMs
- `GET | POST /api/v1/products/tax-categories` (`products.tax.read` / `products.tax.manage`) — 7 default GST slabs + custom org tax categories

---

## 8. Invoices Microservice Endpoints (`/api/v1/invoices`)

All routes require `Authorization: Bearer <jwt>`, valid `X-Organization-Id: <org_uuid>`, and deny-by-default `invoices.*` permissions:
- `GET /api/v1/invoices/summary` & `GET /api/v1/invoices/stats` (`invoices.read`) — Real draft/issued/overdue counts, per-currency breakdowns, and billed/outstanding obligations (not cash receipts)
- `GET /api/v1/invoices/search` (`invoices.read`) — Search invoice numbers, draft references, PO numbers, and customer names
- `GET | PUT /api/v1/invoices/numbering-config` (`invoices.read` / `invoices.manage_numbering`) — Configure prefix, `{PREFIX}/{FY}/{YYYY}/{SEQ}` format, padding length, and reset policy
- `GET | POST /api/v1/invoices` (`invoices.read` / `invoices.create`) — List/filter (`status`, `customerId`, `currency`, `dateFrom`, `dateTo`, `overdueOnly`) or create invoice drafts with exact decimal math
- `GET | PUT | PATCH | DELETE /api/v1/invoices/:id` (`invoices.read` / `invoices.update_draft` or `invoices.update` / `invoices.delete_draft`) — Inspect full document, edit draft, or delete unissued draft (409 Conflict for issued/paid/voided)
- `GET /api/v1/invoices/:id/preview` (`invoices.read`) — Generate structured proforma/draft or issued invoice preview from stored snapshots
- `POST /api/v1/invoices/:id/issue` (`invoices.issue`) — Assign sequential invoice number, lock snapshots, set balance due, emit `invoice.issued.v1`
- `POST /api/v1/invoices/:id/void` (`invoices.void`) — Void unpaid invoice with mandatory audit reason
- `POST /api/v1/invoices/:id/revise` (`invoices.create`) — Clone invoice into a new draft revision
- `GET /api/v1/invoices/:id/pdf` (`invoices.export` or `invoices.read`) — Render printable `%PDF-1.4` B2B invoice document from stored snapshots
- `GET /api/v1/invoices/:id/history` & `GET /api/v1/invoices/:id/activity` (`invoices.read`) — View combined status transitions and chronological invoice audit timeline

---

## 9. Payments Microservice Endpoints (`/api/v1/payments`)

All routes require `Authorization: Bearer <jwt>`, valid `X-Organization-Id: <org_uuid>`, and deny-by-default `payments.*` RBAC permissions:
- `GET /api/v1/payments/stats` & `GET /api/v1/payments/stats/dashboard` (`payments.read`) &mdash; Aggregated payment metrics: total collected, unallocated balance, reversed amount, refunded amount, and status counts.
- `GET /api/v1/payments/unallocated` (`payments.read`) &mdash; Returns payments with positive unallocated balance (`unallocated_amount > 0` and status `recorded` or `partially_allocated`), with optional `customerId` filter.
- `GET /api/v1/payments` (`payments.read`) &mdash; List payments with search, pagination (`page`, `limit`), sorting (`sortBy`, `sortOrder`), and filtering (`customerId`, `paymentMethod`, `status`, `dateFrom`, `dateTo`, `hasUnallocatedBalance`).
- `POST /api/v1/payments` (`payments.record` or `payments.create`) &mdash; Record an external payment with idempotency protection (`Idempotency-Key` header). Auto-generates `PAY-XXXXXX` reference and allocates optionally against specified invoices atomically.
- `GET /api/v1/payments/:id` (`payments.read`) &mdash; Fetch complete payment details, active allocations, reversals, refunds, customer snapshot, and activity audit timeline.
- `POST /api/v1/payments/:id/allocate` (`payments.allocate`) &mdash; Allocate unallocated payment balance against one or more open/partially-paid issued invoices. Verifies customer boundary, locks records atomically, updates invoice balance due, and emits `payment.allocated.v1`.
- `POST /api/v1/payments/:id/allocations/:allocationId/reverse` (`payments.reverse`) &mdash; Reverse a specific allocation. Restores unallocated payment balance, restores invoice balance due, marks allocation `reversed`, and emits `payment.allocation_reversed.v1`.
- `POST /api/v1/payments/:id/reverse` (`payments.reverse`) &mdash; Atomically reverses all active allocations, marks the payment `reversed`, restores balances across all linked invoices, and emits `payment.reversed.v1`.
- `POST /api/v1/payments/:id/refund` (`payments.refund`) &mdash; Issue a refund bounded strictly by current `unallocated_amount`. Updates payment status, records immutable refund record, and emits `payment.refund_recorded.v1`.
- `GET /api/v1/payments/:id/receipt` (`payments.read` or `payments.export`) &mdash; Retrieve structured payment receipt with allocated invoices, customer metadata, and transaction proof.
- `GET /api/v1/payments/:id/activity` (`payments.read`) &mdash; Chronological payment audit timeline.
- `GET /api/v1/payments/customer/:customerId/history` (`payments.view_customer_history` or `payments.read`) &mdash; Complete payment and settlement history for a customer.

## 10. Reconciliation Microservice Endpoints (`/api/v1/reconciliation`)

All routes require `Authorization: Bearer <jwt>`, valid `X-Organization-Id: <org_uuid>`, and deny-by-default `reconciliation.*` RBAC permissions:
- `GET /api/v1/reconciliation/reports/summary` & `GET /api/v1/reconciliation/summary` (`reconciliation.read` or `reconciliation.reports.export`) &mdash; Aggregated KPIs: completion rate, active bank accounts, unreconciled items, open exceptions, and per-currency matched/unmatched balances.
- `GET /api/v1/reconciliation/reports/unmatched-transactions` & `GET /api/v1/reconciliation/reports/discrepancies` (`reconciliation.read` or `reconciliation.reports.export`) &mdash; Transaction breakdown and discrepancy reports.
- `GET | POST /api/v1/reconciliation/bank-accounts` (`reconciliation.read` / `reconciliation.bank_accounts.manage`) &mdash; List bank accounts or configure a new bank account with masked identifier (`••••1234`), balances, currency, and cryptographic hashes without exposing raw credentials.
- `GET | PUT | PATCH /api/v1/reconciliation/bank-accounts/:id` (`reconciliation.read` / `reconciliation.bank_accounts.manage`) &mdash; View detail, update account settings, or activate/deactivate account status.
- `POST /api/v1/reconciliation/statements/inspect` (`reconciliation.statements.upload` or `reconciliation.read`) &mdash; Parse raw CSV data or uploaded file, detect delimiters and encoding, return detected headers and preview rows for frontend column mapping.
- `POST /api/v1/reconciliation/statements/process` & `POST /api/v1/reconciliation/statements/upload` (`reconciliation.statements.process` or `reconciliation.statements.upload`) &mdash; Import bank statement with column mapping, opening/closing balance verification, and SHA-256 duplicate file rejection (`409 Conflict`).
- `GET /api/v1/reconciliation/statements` & `GET /api/v1/reconciliation/statements/:id` (`reconciliation.read` or `reconciliation.statements.upload`) &mdash; List statements or fetch statement details with transactions.
- `GET /api/v1/reconciliation/matching/candidates` & `GET /api/v1/reconciliation/matching/candidates/:id` (`reconciliation.matches.view` or `reconciliation.read`) &mdash; Query ranked payment candidates for a bank transaction using explainable 5-tier scoring rules (0–100 score).
- `POST /api/v1/reconciliation/matching/manual` (`reconciliation.matches.create`) &mdash; Link bank statement transaction with recorded payment, verify currency, lock status, and record audit activity.
- `POST /api/v1/reconciliation/matching/auto` (`reconciliation.matches.create`) &mdash; Execute batch automated matching across unmatched transactions with duplicate claim prevention.
- `GET /api/v1/reconciliation/matching/matches` (`reconciliation.matches.view` or `reconciliation.read`) &mdash; List matching records with filters (`status`, `type`, `sessionId`).
- `POST /api/v1/reconciliation/matching/:id/approve` (`reconciliation.matches.approve`) &mdash; Formally approve a confirmed match.
- `POST /api/v1/reconciliation/matching/:id/reverse` (`reconciliation.matches.reverse`) &mdash; Reverse a match with mandatory audit reason, restoring the bank transaction to `unmatched`.
- `POST /api/v1/reconciliation/sessions` (`reconciliation.sessions.complete` or `reconciliation.create`) &mdash; Create sequential reconciliation session (`REC-YYYYMM-XXXXX`).
- `GET /api/v1/reconciliation/sessions` & `GET /api/v1/reconciliation/sessions/:id` (`reconciliation.read` or `reconciliation.sessions.complete`) &mdash; List sessions or view detail.
- `POST /api/v1/reconciliation/sessions/:id/complete` (`reconciliation.sessions.complete`) &mdash; Finalize matching and mark session completed for approval.
- `POST /api/v1/reconciliation/sessions/:id/approve` (`reconciliation.sessions.approve`) &mdash; Approve session (separation of duties strictly enforced: creator/completer cannot approve).
- `POST /api/v1/reconciliation/exceptions` (`reconciliation.exceptions.manage`) &mdash; Log discrepancy exception (`unmatched_bank_credit`, `unmatched_bank_debit`, `unmatched_payment`, `amount_mismatch`, `reversal_discrepancy`).
- `GET /api/v1/reconciliation/exceptions` & `GET /api/v1/reconciliation/exceptions/:id` (`reconciliation.exceptions.manage` or `reconciliation.read`) &mdash; List or view exception details.
- `PUT | PATCH /api/v1/reconciliation/exceptions/:id/assign` (`reconciliation.exceptions.manage`) &mdash; Assign exception to user for investigation.
- `POST /api/v1/reconciliation/exceptions/:id/resolve` (`reconciliation.exceptions.manage`) &mdash; Resolve exception with audit notes.
- `GET /api/v1/reconciliation/docs/openapi.json` &mdash; OpenAPI 3.0 specification.
- `GET /health` &mdash; Microservice health probe.

---

## 11. Collections Microservice Endpoints (`/api/v1/collections`)

All routes require `Authorization: Bearer <jwt>`, valid `X-Organization-Id: <org_uuid>`, and deny-by-default `collections.*` RBAC permissions:
- `GET /api/v1/collections/analytics/dashboard` (`collections.analytics.read` or `collections.cases.read`) &mdash; Aggregated portfolio metrics: total cases, open cases, critical cases, total outstanding, collection rate, broken promises, and open disputes.
- `GET /api/v1/collections/analytics/aging` (`collections.analytics.read`) &mdash; Receivables aging analysis across 6 buckets (`not_yet_due`, `1_30`, `31_60`, `61_90`, `91_120`, `over_120`) segregated strictly by currency.
- `POST /api/v1/collections/cases` (`collections.cases.create`) &mdash; Open new collection case. Auto-generates `CAS-YYYYMM-XXXXX` reference and computes initial priority score.
- `GET /api/v1/collections/cases` (`collections.cases.read`) &mdash; List collection cases with search, pagination (`page`, `limit`), and filters (`caseStatus`, `priorityBand`, `assignedTo`).
- `GET /api/v1/collections/cases/:id` (`collections.cases.read`) &mdash; Fetch complete case details including customer snapshot, tasks, promises, disputes, history, and communication activity timeline.
- `PATCH /api/v1/collections/cases/:id` (`collections.cases.manage`) &mdash; Update case status, priority band, notes, or assignee.
- `POST /api/v1/collections/cases/:id/recalculate-priority` (`collections.cases.manage`) &mdash; On-demand re-execution of 6-factor prioritization scoring engine.
- `GET /api/v1/collections/cases/:id/history` (`collections.cases.read`) &mdash; Audit trail of case state and priority transitions.
- `POST /api/v1/collections/cases/:id/promises` (`collections.promises.create`) &mdash; Record debtor promise to pay. Invariant: Does not alter invoice balance upon creation.
- `GET /api/v1/collections/cases/:id/promises` (`collections.promises.read`) &mdash; List promises to pay for a case.
- `PATCH /api/v1/collections/promises/:id/status` (`collections.promises.manage`) &mdash; Update promise status (`pending`, `fulfilled`, `partially_fulfilled`, `broken`, `cancelled`).
- `POST /api/v1/collections/promises/:id/evaluate` (`collections.promises.manage`) &mdash; Authoritatively evaluate promise fulfillment against Payments Service allocations.
- `POST /api/v1/collections/cases/:id/disputes` (`collections.disputes.create`) &mdash; Raise billing dispute across 8 supported categories.
- `GET /api/v1/collections/cases/:id/disputes` (`collections.disputes.read`) &mdash; List disputes for a case.
- `PATCH /api/v1/collections/disputes/:id/resolve` (`collections.disputes.resolve`) &mdash; Resolve dispute with non-destructive resolution outcome (`upheld`, `denied`, `partially_upheld`, `withdrawn`).
- `POST /api/v1/collections/cases/:id/tasks` (`collections.tasks.create`) &mdash; Schedule follow-up collection task.
- `GET /api/v1/collections/cases/:id/tasks` (`collections.tasks.read`) &mdash; List tasks for a case.
- `PATCH /api/v1/collections/tasks/:id` (`collections.tasks.manage`) &mdash; Update task status, due date, or complete task.
- `POST /api/v1/collections/cases/:id/activities` (`collections.cases.manage`) &mdash; Log debtor communication activity.
- `POST /api/v1/collections/rules` (`collections.rules.manage`) &mdash; Define automation rule.
- `GET /api/v1/collections/rules` (`collections.rules.read`) &mdash; List automation rules.
- `POST /api/v1/collections/rules/execute` (`collections.rules.execute`) &mdash; Trigger automated rule evaluation.
- `GET /api/v1/collections/docs/openapi.json` &mdash; OpenAPI 3.0 specification.
- `GET /health` &mdash; Microservice health probe.

---

## 12. Standard Error Envelope Format

All unhandled errors and operational client exceptions return a structured error response:

```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Endpoint not found: GET /api/v1/unknown",
    "statusCode": 404,
    "details": null,
    "timestamp": "2026-11-03T10:00:00.000Z",
    "correlationId": "0bf7677f-1d48-4cb3-a550-e4ea6c28fdb7"
  }
}
```
