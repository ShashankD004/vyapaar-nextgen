# Architecture Note: Workflow Orchestration & Boundaries

1. **Ownership Boundary**: Workflow Service owns orchestration state (`workflow_definitions`, `workflow_instances`, `workflow_tasks`, `workflow_decisions`, `workflow_history`). It never directly mutates another service's database.
2. **Event-Driven Entry**: Inbound RabbitMQ events (`credit_note.submitted.v1`, `invoice.high_value_pending.v1`) are consumed idempotently via `processed_events`.
3. **Authorized Action Execution**: Domain services (`credit-notes`, `invoices`, `payments`, `collections`, `exports`, `reporting`) remain the sole authority for validating and mutating their domain entities when called by `domain-action.service.js`.
4. **Audit & Notifications**: Every workflow lifecycle event (`workflow.instance_started.v1`, `workflow.task_assigned.v1`, `workflow.decision_recorded.v1`, `workflow.task_escalated.v1`, `workflow.instance_completed.v1`, `workflow.instance_failed.v1`) is published via the Transactional Outbox to `vyapaar.events.topic`, consumed by Audit Service and Notifications Service.
