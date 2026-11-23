export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN — Audit Microservice API',
    version: '0.1.0',
    description: 'Enterprise append-only immutable audit trail with SHA-256 cryptographic hash-chaining, server-side redaction, tamper detection, and compliance export.'
  },
  paths: {
    '/health': {
      get: {
        summary: 'Liveness health check',
        responses: { '200': { description: 'Service operational' } }
      }
    },
    '/ready': {
      get: {
        summary: 'Readiness check',
        responses: { '200': { description: 'Database and dependencies operational' } }
      }
    },
    '/api/v1/audit/events': {
      get: {
        summary: 'Query audit events with multidimensional filtering',
        parameters: [
          { name: 'actor_id', in: 'query', schema: { type: 'string' } },
          { name: 'action', in: 'query', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'resource_type', in: 'query', schema: { type: 'string' } },
          { name: 'resource_id', in: 'query', schema: { type: 'string' } },
          { name: 'outcome', in: 'query', schema: { type: 'string' } },
          { name: 'start_date', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'end_date', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } }
        ],
        responses: { '200': { description: 'Paginated audit events list' } }
      },
      post: {
        summary: 'Record audit event directly (authorized internal / service call)',
        responses: { '201': { description: 'Audit event recorded and chained' } }
      }
    },
    '/api/v1/audit/events/{id}': {
      get: {
        summary: 'Get single audit event details with cryptographic verification status',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
        ],
        responses: { '200': { description: 'Audit event record with verification status' } }
      }
    },
    '/api/v1/audit/dashboard': {
      get: {
        summary: 'Get audit compliance metrics, security alerts, and event breakdown',
        responses: { '200': { description: 'Dashboard metrics' } }
      }
    },
    '/api/v1/audit/integrity/verify': {
      post: {
        summary: 'Perform cryptographic verification on the tenant hash chain',
        responses: { '200': { description: 'Integrity verification result and checkpoint' } }
      }
    },
    '/api/v1/audit/integrity/checkpoints': {
      get: {
        summary: 'List past cryptographic integrity checkpoints',
        responses: { '200': { description: 'List of checkpoints' } }
      }
    },
    '/api/v1/audit/export': {
      post: {
        summary: 'Export audit events to CSV or JSON with self-auditing',
        responses: { '200': { description: 'Export payload' } }
      }
    }
  }
};
