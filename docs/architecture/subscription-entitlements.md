# Architecture Note: Subscription Entitlements & Payment Boundaries

1. **Customer Receivables vs Platform SaaS Billing**: Customer `invoices` (`4006`) and `payments` (`4007`) handle B2B receivables between tenant organizations and their buyers. Subscriptions (`4022`) manages tenant SaaS billing records (`subscription_billing_records`) and awaits authoritative payment confirmation events without directly querying `payments` DB tables.
2. **Backend Enforcement**: File Storage (`4021`) queries `GET /api/v1/subscriptions/usage/storage_bytes` to enforce storage limits, and consumes/produces `file.available.v1` / `file.deleted.v1` events which Subscriptions processes idempotently to maintain accurate storage usage.
