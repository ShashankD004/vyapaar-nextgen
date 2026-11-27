# Module 20 — Workflow Microservice (`@vyapaar/workflow`)

## 1. Overview & Purpose

The **Workflow Microservice** (`apps/api/services/workflow/`, Port `4020`) governs multi-step approvals, dual-control separation of duties, declarative conditional routing, SLA deadline escalation, and authorized cross-service orchestration across Vyapaar NextGEN.

---

## 2. Database Schema & Migrations

Migration: `apps/api/services/workflow/migrations/20261120000001-create-workflow-tables.cjs`

| Table | Purpose |
| :--- | :--- |
| `workflow_definitions` | Versioned system & custom workflow templates with declarative conditions |
| `workflow_instances` | Running/completed workflow instances pinned to immutable `definitionSnapshot` |
| `workflow_tasks` | Sequential and parallel approval tasks with `dueAt` SLA deadlines |
| `workflow_decisions` | Immutable decision log (`approve`, `reject`, `request_changes`, `reassign`) |
| `workflow_history` | Chronological instance execution & audit timeline |
| `outbox_events` | Transactional CloudEvents v1.0 outbox |
| `processed_events` | Idempotent inbound event deduplication |

---

## 3. Security & Correctness Guarantees

- **Immutable Definition Versioning**: Updating a definition publishes `version + 1`; running instances stay pinned to the exact `definitionVersion` & `definitionSnapshot` they started on.
- **Constrained Declarative Conditions**: Evaluates `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `in`, `contains`, `exists`, `and`, `or` using exact BigInt fixed-point decimal comparisons — zero `eval`, arbitrary JS, or raw SQL.
- **Dual-Control Separation of Duties**: Initiators are blocked (`403 SELF_APPROVAL_FORBIDDEN`) from approving or deciding their own workflow requests unless explicitly configured (`allowSelfApproval: true`).
- **Decision-Time Access Verification**: Revalidates actor's active organization membership, role, and permission (`workflows.approve` / `workflows.reassign`) at decision time via Access Control (`access-verifier.service.js`).
- **Domain Action Safety**: Downstream actions (`credit_notes.issue`, `invoices.issue`, `payments.reverse`, `collections.assign`, `exports.run`, `reporting.run`) invoke owning service APIs with caller authorization; failures mark the workflow `failed` and emit `workflow.instance_failed.v1`.
