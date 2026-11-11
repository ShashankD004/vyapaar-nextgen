# Distributed Event Catalog

## 1. Overview & CloudEvents Specification

Vyapaar NextGEN uses an asynchronous, decoupled event-driven architecture powered by RabbitMQ. All event payloads are encapsulated using the CloudEvents v1.0 standard provided by `@vyapaar/shared`.

Transactional producers (such as the Organizations Microservice) implement the **Transactional Outbox Pattern**: events are written atomically within the database transaction to `outbox_events` and published to RabbitMQ topic exchange `vyapaar.events.topic`.

---

## 2. Event Naming Conventions & Routing Keys

Event types follow the platform naming hierarchy:
`vyapaar.<entity>.<action>`

AMQP Topic Routing Keys follow the versioned pattern:
`<entity>.<action>.v1`

---

## 3. Organizations Microservice Event Matrix (Implemented in Module 3)

| Event Type | Routing Key | Aggregate | Payload Highlights | Trigger Condition |
| :--- | :--- | :--- | :--- | :--- |
| `vyapaar.organization.created` | `organization.created.v1` | `organization` | `id`, `name`, `legal_name`, `organization_code`, `status`, `created_by` | New organization registered |
| `vyapaar.organization.updated` | `organization.updated.v1` | `organization` | `id`, `name`, `legal_name`, `business_email`, `website`, `updated_at` | Organization profile updated |
| `vyapaar.organization.suspended` | `organization.suspended.v1` | `organization` | `id`, `reason`, `suspended_at` | Organization suspended by owner |
| `vyapaar.organization.reactivated` | `organization.reactivated.v1` | `organization` | `id`, `reactivated_at` | Suspended organization reactivated |
| `vyapaar.membership.created` | `membership.created.v1` | `organization_member` | `id`, `organization_id`, `user_id`, `membership_role`, `membership_status` | Member joins (initial creator or invitation accepted) |
| `vyapaar.membership.role_changed` | `membership.role_changed.v1` | `organization_member` | `id`, `organization_id`, `user_id`, `previous_role`, `new_role`, `updated_by` | Member role promoted or demoted |
| `vyapaar.membership.removed` | `membership.removed.v1` | `organization_member` | `id`, `organization_id`, `user_id`, `removed_by`, `removed_at` | Member removed from organization |
| `vyapaar.invitation.created` | `invitation.created.v1` | `organization_invitation`| `id`, `organization_id`, `invited_email`, `invited_by`, `proposed_membership_role` | Member invitation issued |
| `vyapaar.invitation.accepted` | `invitation.accepted.v1` | `organization_invitation`| `id`, `organization_id`, `invited_email`, `user_id`, `accepted_at` | Invitation token consumed |
| `vyapaar.invitation.revoked` | `invitation.revoked.v1` | `organization_invitation`| `id`, `organization_id`, `invited_email`, `revoked_by`, `revoked_at` | Pending invitation cancelled |

---

## 4. Access Control Microservice Event Matrix (Implemented in Module 4)

| Event Type | Routing Key | Aggregate | Payload Highlights | Trigger Condition |
| :--- | :--- | :--- | :--- | :--- |
| `vyapaar.role.created` | `role.created.v1` | `role` | `id`, `organization_id`, `role_key`, `display_name`, `created_by` | Custom role created |
| `vyapaar.role.updated` | `role.updated.v1` | `role` | `id`, `organization_id`, `display_name`, `description`, `updated_by` | Custom role updated |
| `vyapaar.role.permissions_updated` | `role.permissions_updated.v1` | `role` | `id`, `organization_id`, `permissions`, `updated_by` | Role permissions replaced |
| `vyapaar.role.archived` | `role.archived.v1` | `role` | `id`, `organization_id`, `archived_by` | Custom role archived |
| `vyapaar.user_role.assigned` | `user_role.assigned.v1` | `user_role_assignment` | `id`, `organization_id`, `user_id`, `role_id`, `assigned_by` | Role assigned to user |
| `vyapaar.user_role.revoked` | `user_role.revoked.v1` | `user_role_assignment` | `id`, `organization_id`, `user_id`, `role_id`, `revoked_by` | Role assignment revoked |

---

## 5. Contract Envelope Definition (TypeScript / JSDoc Reference)

```typescript
interface EventEnvelope<T = unknown> {
  id: string;               // UUID v4
  specversion: '1.0';       // Standard CloudEvents version
  type: string;             // Domain event identifier
  source: string;           // Producer URI path (e.g., '/services/organizations-service')
  time: string;             // ISO 8601 UTC timestamp
  datacontenttype: 'application/json';
  correlationId: string;    // Distributed tracing UUID
  metadata: {
    schemaVersion: string;  // e.g., '1.0.0'
    aggregateType?: string; // e.g., 'organization'
    aggregateId?: string;   // UUID
  };
  data: T;                  // Typed business payload
}
```
