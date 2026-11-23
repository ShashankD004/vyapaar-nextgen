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

## 5. Customers Microservice Event Matrix (Implemented in Module 5)

| Event Type | Routing Key | Aggregate | Payload Highlights | Trigger Condition |
| :--- | :--- | :--- | :--- | :--- |
| `vyapaar.customer.created` | `customer.created.v1` | `customer` | `id`, `organization_id`, `customer_code`, `customer_name`, `gstin` | Customer onboarded |
| `vyapaar.customer.updated` | `customer.updated.v1` | `customer` | `id`, `organization_id`, `customer_code`, `updated_fields` | Customer profile updated |
| `vyapaar.customer.archived` | `customer.archived.v1` | `customer` | `id`, `organization_id`, `customer_code`, `archived_at` | Customer soft-archived |
| `vyapaar.customer.restored` | `customer.restored.v1` | `customer` | `id`, `organization_id`, `customer_code`, `restored_at` | Archived customer restored |
| `vyapaar.customer.contact_added` | `customer.contact_added.v1` | `customer_contact` | `id`, `organization_id`, `customer_id`, `is_primary` | Contact added |
| `vyapaar.customer.contact_updated` | `customer.contact_updated.v1` | `customer_contact` | `id`, `organization_id`, `customer_id`, `is_primary` | Contact or primary updated |
| `vyapaar.customer.address_added` | `customer.address_added.v1` | `customer_address` | `id`, `organization_id`, `customer_id`, `address_type`, `country` | Address added |
| `vyapaar.customer.address_updated` | `customer.address_updated.v1` | `customer_address` | `id`, `organization_id`, `customer_id`, `address_type`, `is_default` | Address or default updated |
| `vyapaar.customer.credit_terms_updated` | `customer.credit_terms_updated.v1` | `customer` | `customer_id`, `credit_limit`, `payment_terms_days`, `credit_status` | Credit policy changed |
| `vyapaar.customer.tag_assigned` | `customer.tag_assigned.v1` | `customer` | `organization_id`, `customer_id`, `tag_id`, `tag_name` | Tag assigned to customer |
| `vyapaar.customer.tag_removed` | `customer.tag_removed.v1` | `customer` | `organization_id`, `customer_id`, `tag_id` | Tag unassigned |

---

## 6. Products Microservice Event Matrix (Implemented in Module 6)

| Event Type | Routing Key | Aggregate | Payload Highlights | Trigger Condition |
| :--- | :--- | :--- | :--- | :--- |
| `vyapaar.product.created` | `product.created.v1` | `product` | `id`, `organization_id`, `sku`, `name`, `product_type`, `selling_price` | Product or service created |
| `vyapaar.product.updated` | `product.updated.v1` | `product` | `id`, `organization_id`, `sku`, `name`, `status` | Product details updated |
| `vyapaar.product.price_changed` | `product.price_changed.v1` | `product` | `id`, `sku`, `previous_selling_price`, `new_selling_price`, `reason` | Selling price or purchase cost modified |
| `vyapaar.product.archived` | `product.archived.v1` | `product` | `id`, `organization_id`, `sku`, `status` | Product soft-archived |
| `vyapaar.product.restored` | `product.restored.v1` | `product` | `id`, `organization_id`, `sku`, `status` | Archived product restored |
| `vyapaar.product.category.created` | `product.category.created.v1` | `product_category` | `id`, `organization_id`, `name`, `slug`, `parent_id` | Category created |
| `vyapaar.product.category.updated` | `product.category.updated.v1` | `product_category` | `id`, `organization_id`, `name`, `status`, `parent_id` | Category updated |
| `vyapaar.product.category.deleted` | `product.category.deleted.v1` | `product_category` | `id`, `organization_id`, `name` | Unused category deleted |
| `vyapaar.product.tax_category.updated` | `product.tax_category.updated.v1` | `product_tax_category` | `id`, `organization_id`, `code`, `tax_rate`, `tax_type` | Custom tax category added |

---

## 7. Invoices Microservice Event Matrix (Implemented in Module 7)

| Event Type | Routing Key | Aggregate | Payload Highlights | Trigger Condition |
| :--- | :--- | :--- | :--- | :--- |
| `vyapaar.invoice.created` | `invoice.created.v1` | `invoice` | `id`, `organization_id`, `draft_reference`, `customer_id`, `grand_total` | Draft invoice created |
| `vyapaar.invoice.updated` | `invoice.updated.v1` | `invoice` | `id`, `organization_id`, `draft_reference`, `grand_total` | Draft invoice modified |
| `vyapaar.invoice.issued` | `invoice.issued.v1` | `invoice` | `id`, `invoice_number`, `customer_id`, `due_date`, `grand_total`, `balance_due` | Invoice legally issued |
| `vyapaar.invoice.voided` | `invoice.voided.v1` | `invoice` | `id`, `invoice_number`, `previous_status`, `void_reason` | Unpaid invoice voided |

---

## 8. Payments Microservice Event Matrix (Implemented in Module 8)

| Event Type | Routing Key | Aggregate | Payload Highlights | Trigger Condition |
| :--- | :--- | :--- | :--- | :--- |
| `vyapaar.payment.created` | `payment.created.v1` | `payment` | `id`, `organization_id`, `payment_reference`, `customer_id`, `amount`, `currency`, `payment_method`, `unallocated_amount` | Payment recorded |
| `vyapaar.payment.allocated` | `payment.allocated.v1` | `payment_allocation` | `id`, `payment_id`, `invoice_id`, `organization_id`, `customer_id`, `allocated_amount`, `currency`, `payment_reference`, `invoice_number_snapshot` | Payment allocated to invoice |
| `vyapaar.payment.allocation_reversed` | `payment.allocation_reversed.v1` | `payment_allocation` | `id`, `payment_id`, `invoice_id`, `organization_id`, `customer_id`, `reversed_amount`, `currency`, `reversal_reason` | Allocation reversed |
| `vyapaar.payment.reversed` | `payment.reversed.v1` | `payment` | `id`, `organization_id`, `payment_reference`, `customer_id`, `reversed_amount`, `currency`, `reversal_reason`, `reversed_allocations` | Entire payment reversed |
| `vyapaar.payment.refund_recorded` | `payment.refund_recorded.v1` | `payment_refund` | `id`, `payment_id`, `organization_id`, `customer_id`, `refund_amount`, `currency`, `refund_method`, `refund_reason` | Refund recorded from unallocated balance |

---

## 9. Reconciliation Microservice Event Matrix (Implemented in Module 9)

| Event Type | Routing Key | Aggregate | Payload Highlights | Trigger Condition |
| :--- | :--- | :--- | :--- | :--- |
| `vyapaar.reconciliation.statement_uploaded` | `reconciliation.statement_uploaded.v1` | `bank_statement` | `id`, `organization_id`, `bank_account_id`, `file_name`, `total_rows` | Statement uploaded |
| `vyapaar.reconciliation.statement_processed` | `reconciliation.statement_processed.v1` | `bank_statement` | `id`, `organization_id`, `bank_account_id`, `imported_rows`, `duplicate_rows`, `total_credit`, `total_debit` | Statement parsed and validated |
| `vyapaar.reconciliation.match_confirmed` | `reconciliation.match_confirmed.v1` | `reconciliation_match` | `id`, `organization_id`, `bank_transaction_id`, `payment_id`, `matched_amount`, `currency`, `confidence_score`, `rule_applied` | Match confirmed manually or auto |
| `vyapaar.reconciliation.match_reversed` | `reconciliation.match_reversed.v1` | `reconciliation_match` | `id`, `organization_id`, `bank_transaction_id`, `payment_id`, `reversal_reason` | Match reversed |
| `vyapaar.reconciliation.exception_created` | `reconciliation.exception_created.v1` | `reconciliation_exception`| `id`, `organization_id`, `bank_transaction_id`, `exception_type`, `severity`, `discrepancy_amount` | Discrepancy exception logged |
| `vyapaar.reconciliation.exception_resolved` | `reconciliation.exception_resolved.v1` | `reconciliation_exception`| `id`, `organization_id`, `resolution_notes`, `resolved_by` | Exception resolved |
| `vyapaar.reconciliation.session_completed` | `reconciliation.session_completed.v1` | `reconciliation_session` | `id`, `organization_id`, `session_reference`, `matched_transactions`, `discrepancy_count` | Session marked completed |
| `vyapaar.reconciliation.session_approved` | `reconciliation.session_approved.v1` | `reconciliation_session` | `id`, `organization_id`, `session_reference`, `approved_by` | Session formally approved |

---

## 10. Collections Microservice Event Matrix (Implemented in Module 10)

| Event Type | Routing Key | Aggregate | Payload Highlights | Trigger Condition |
| :--- | :--- | :--- | :--- | :--- |
| `vyapaar.collection_case.created` | `collection_case.created.v1` | `collection_case` | `id`, `organization_id`, `case_reference`, `customer_id`, `total_outstanding`, `currency`, `priority_band` | New collection case opened |
| `vyapaar.collection_case.status_changed` | `collection_case.status_changed.v1` | `collection_case` | `id`, `organization_id`, `case_reference`, `previous_status`, `new_status`, `reason`, `updated_by` | Case status transitioned |
| `vyapaar.collection_case.priority_updated` | `collection_case.priority_updated.v1` | `collection_case` | `id`, `organization_id`, `case_reference`, `priority_score`, `priority_band`, `scoring_breakdown` | Case priority recalculated |
| `vyapaar.collection_promise.created` | `collection_promise.created.v1` | `collection_promise` | `id`, `organization_id`, `case_id`, `promised_amount`, `currency`, `promised_payment_date` | Promise to pay recorded |
| `vyapaar.collection_promise.status_changed` | `collection_promise.status_changed.v1` | `collection_promise` | `id`, `organization_id`, `case_id`, `previous_status`, `new_status`, `fulfilled_amount` | Promise evaluated or status updated |
| `vyapaar.collection_dispute.created` | `collection_dispute.created.v1` | `collection_dispute` | `id`, `organization_id`, `case_id`, `invoice_id`, `dispute_reason`, `disputed_amount`, `currency` | Billing dispute raised |
| `vyapaar.collection_dispute.resolved` | `collection_dispute.resolved.v1` | `collection_dispute` | `id`, `organization_id`, `case_id`, `resolution_outcome`, `resolution_notes`, `resolved_by` | Dispute resolved |
| `vyapaar.collection_task.created` | `collection_task.created.v1` | `collection_task` | `id`, `organization_id`, `case_id`, `task_type`, `due_date`, `assigned_to` | Task scheduled manually or via rules |
| `vyapaar.collection_task.completed` | `collection_task.completed.v1` | `collection_task` | `id`, `organization_id`, `case_id`, `task_type`, `completed_at`, `completed_by` | Task completed |

---

## 11. Contract Envelope Definition (TypeScript / JSDoc Reference)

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
