export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN — Collections & Intelligent Cash Recovery Microservice API',
    version: '1.0.0',
    description:
      'Enterprise receivables recovery management, explainable prioritization, promise-to-pay tracking, dispute resolution, aging analysis, and automated collection workflows.'
  },
  servers: [
    {
      url: '/api/v1/collections',
      description: 'API Gateway Collections Proxy Route'
    },
    {
      url: 'http://localhost:4009',
      description: 'Direct Collections Service Instance'
    }
  ],
  paths: {
    '/health': {
      get: {
        summary: 'Liveness probe',
        responses: { '200': { description: 'Service is alive' } }
      }
    },
    '/ready': {
      get: {
        summary: 'Readiness probe',
        responses: { '200': { description: 'Database and dependencies ready' } }
      }
    },
    '/dashboard': {
      get: {
        summary: 'Collection dashboard KPIs, aging overview, and queue counts',
        responses: { '200': { description: 'Dashboard metrics retrieved' } }
      }
    },
    '/aging': {
      get: {
        summary: 'Receivables aging analysis report by currency and bucket',
        responses: { '200': { description: 'Aging analysis report' } }
      }
    },
    '/cases': {
      get: {
        summary: 'List collection recovery cases',
        responses: { '200': { description: 'Paginated list of collection cases' } }
      },
      post: {
        summary: 'Open a new collection case for a customer or invoice',
        responses: { '201': { description: 'Case created' } }
      }
    },
    '/cases/{id}': {
      get: {
        summary: 'Retrieve case details with timeline, tasks, promises, and disputes',
        responses: { '200': { description: 'Case detail' } }
      }
    },
    '/cases/{id}/assign': {
      patch: {
        summary: 'Assign or reassign collector to case',
        responses: { '200': { description: 'Collector assigned' } }
      }
    },
    '/cases/{id}/status': {
      patch: {
        summary: 'Update case status',
        responses: { '200': { description: 'Status updated' } }
      }
    },
    '/cases/{id}/priority': {
      patch: {
        summary: 'Manually adjust case priority with audit justification',
        responses: { '200': { description: 'Priority updated' } }
      }
    },
    '/cases/{id}/close': {
      post: {
        summary: 'Formally close a collection case',
        responses: { '200': { description: 'Case closed' } }
      }
    },
    '/cases/{id}/activities': {
      get: {
        summary: 'List recovery interaction history for a case',
        responses: { '200': { description: 'List of activities' } }
      },
      post: {
        summary: 'Record customer contact or recovery note',
        responses: { '201': { description: 'Activity recorded' } }
      }
    },
    '/tasks': {
      get: {
        summary: 'List collection tasks',
        responses: { '200': { description: 'List of tasks' } }
      },
      post: {
        summary: 'Create follow-up task',
        responses: { '201': { description: 'Task created' } }
      }
    },
    '/tasks/{id}/complete': {
      post: {
        summary: 'Mark task completed',
        responses: { '200': { description: 'Task completed' } }
      }
    },
    '/promises': {
      get: {
        summary: 'List payment promises',
        responses: { '200': { description: 'List of promises' } }
      },
      post: {
        summary: 'Record formal customer payment promise',
        responses: { '201': { description: 'Promise recorded' } }
      }
    },
    '/disputes': {
      get: {
        summary: 'List customer billing disputes',
        responses: { '200': { description: 'List of disputes' } }
      },
      post: {
        summary: 'Open a billing dispute',
        responses: { '201': { description: 'Dispute opened' } }
      }
    },
    '/rules': {
      get: {
        summary: 'List automated recovery rules',
        responses: { '200': { description: 'List of rules' } }
      },
      post: {
        summary: 'Configure new automated recovery rule',
        responses: { '201': { description: 'Rule configured' } }
      }
    }
  }
};
