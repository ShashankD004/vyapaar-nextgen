export const exportOpenApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN Exports Service API',
    version: '1.0.0',
    description:
      'Asynchronous multi-tenant Business Data Exports Microservice supporting CSV, XLSX, PDF, and JSON generation with column-level RBAC, spreadsheet formula injection neutralization, SHA-256 checksums, and time-limited authorized downloads.'
  },
  servers: [
    { url: '/api/v1/exports', description: 'Exports Service via API Gateway' },
    { url: 'http://localhost:4015/api/v1/exports', description: 'Direct Exports Service' }
  ],
  paths: {
    '/templates': { get: { summary: 'List available export dataset templates and permitted columns' } },
    '/formats': { get: { summary: 'List supported export file formats (csv, xlsx, pdf, json)' } },
    '/stats': { get: { summary: 'Get real export job counts and storage usage' } },
    '/': {
      get: { summary: 'List export job history for the authorized requester or admin' },
      post: { summary: 'Queue a new asynchronous export job' }
    },
    '/{id}': { get: { summary: 'Get export job status and metadata' } },
    '/{id}/summary': { get: { summary: 'Get export job configuration summary and checksum' } },
    '/{id}/cancel': { post: { summary: 'Cancel a queued or processing export job' } },
    '/{id}/download': { get: { summary: 'Authorized, checksum-verified export file download' } }
  }
};
