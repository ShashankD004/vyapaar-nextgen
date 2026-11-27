export const workflowOpenApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN — Workflow Service',
    version: '0.1.0',
    description: 'Enterprise approval, SLA escalation, and cross-service orchestration engine.'
  },
  paths: {
    '/api/v1/workflows/definitions': { get: { summary: 'List workflow definitions' }, post: { summary: 'Create or version workflow definition' } },
    '/api/v1/workflows/instances': { get: { summary: 'List workflow instances' }, post: { summary: 'Start workflow instance' } },
    '/api/v1/workflows/tasks/my': { get: { summary: 'List pending tasks assigned to current user or roles' } },
    '/api/v1/workflows/tasks/{id}/approve': { post: { summary: 'Approve task' } },
    '/api/v1/workflows/tasks/{id}/reject': { post: { summary: 'Reject task' } },
    '/api/v1/workflows/summary': { get: { summary: 'Get workflow summary metrics' } }
  }
};
