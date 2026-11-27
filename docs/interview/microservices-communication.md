# Interview Prep: Microservices Communication

- **Synchronous**: Authenticated internal HTTP calls (e.g., Workflow calling `invoices.issue`, File Storage querying Subscriptions quota).
- **Asynchronous**: RabbitMQ topic exchange `vyapaar.events.topic` using CloudEvents v1.0 envelopes.
- **Transactional Outbox & Idempotency**: Services write events to `outbox_events` in the same DB transaction as state changes; consumers record `event_id` in `processed_events` to prevent duplicate processing (e.g., duplicate payment confirmations never double-extend subscriptions).
- **When RabbitMQ is Unavailable**: Services degrade gracefully — outbox events remain `pending` in the database and flush once RabbitMQ reconnects.
