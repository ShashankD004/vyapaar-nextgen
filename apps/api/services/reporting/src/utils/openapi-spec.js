export const reportingOpenApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN Reporting Service API',
    version: '1.0.0',
    description:
      'Multi-tenant Business Reporting Microservice offering 14 standardized Financial, Collections, Reconciliation, Customer, Product, and Operational reports with exact BigInt currency grouping, 6-bucket ageing, CSV/XLSX/PDF/JSON output, and timezone-aware scheduled reports.'
  },
  servers: [
    { url: '/api/v1/reports', description: 'Reporting Service via API Gateway' },
    { url: 'http://localhost:4017/api/v1/reports', description: 'Direct Reporting Service' }
  ],
  paths: {
    '/': { get: { summary: 'List report catalogue definitions' } },
    '/categories': { get: { summary: 'List report categories' } },
    '/{reportCode}': { get: { summary: 'Get report definition metadata' } },
    '/{reportCode}/run': { post: { summary: 'Execute a report with validated filters and output format' } },
    '/executions': { get: { summary: 'List report execution history' } },
    '/executions/{id}': { get: { summary: 'Get report execution details & rows' } },
    '/executions/{id}/cancel': { post: { summary: 'Cancel queued/running execution' } },
    '/executions/{id}/download': { get: { summary: 'Download generated report in CSV/XLSX/PDF/JSON' } },
    '/schedules': {
      get: { summary: 'List scheduled reports' },
      post: { summary: 'Create a timezone-aware scheduled report' }
    },
    '/schedules/{id}': {
      patch: { summary: 'Update or pause a scheduled report' },
      delete: { summary: 'Delete a scheduled report' }
    }
  }
};
