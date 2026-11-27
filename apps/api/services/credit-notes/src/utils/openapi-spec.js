export const creditNoteOpenApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN Credit Notes Service API',
    version: '1.0.0',
    description:
      'Multi-tenant Credit Notes Microservice managing partial and full invoice credit adjustments, GST tax breakdowns, dual-control approvals, concurrency-safe numbering, PDF snapshot rendering, and Invoices Service balance coordination.'
  },
  servers: [
    { url: '/api/v1/credit-notes', description: 'Credit Notes Service via API Gateway' },
    { url: 'http://localhost:4014/api/v1/credit-notes', description: 'Direct Credit Notes Service' }
  ],
  paths: {
    '/stats': { get: { summary: 'Get real Credit Notes dashboard KPI metrics' } },
    '/export': { get: { summary: 'Bulk export credit notes in CSV or JSON format' } },
    '/approval-config': {
      get: { summary: 'Get organization credit note approval threshold & dual-control policy' },
      put: { summary: 'Update organization credit note approval policy' }
    },
    '/numbering-config': {
      get: { summary: 'Get organization credit note numbering prefix & sequence' },
      put: { summary: 'Update organization credit note numbering prefix' }
    },
    '/': {
      get: { summary: 'List credit notes with search, status, date, and customer filters' },
      post: { summary: 'Create a draft credit note against an eligible issued invoice' }
    },
    '/invoice/{invoiceId}': {
      get: { summary: 'List all credit notes and remaining creditable balance for an invoice' }
    },
    '/number/{creditNoteNumber}': {
      get: { summary: 'Lookup a credit note by its issued number' }
    },
    '/{id}': {
      get: { summary: 'Get credit note details with lines, tax snapshots, applications, and activity' },
      patch: { summary: 'Update a DRAFT credit note' }
    },
    '/{id}/submit': { post: { summary: 'Submit draft credit note for approval' } },
    '/{id}/approve': { post: { summary: 'Approve a pending credit note (enforces dual control)' } },
    '/{id}/reject': { post: { summary: 'Reject a pending credit note back to DRAFT with reason' } },
    '/{id}/issue': { post: { summary: 'Issue an approved (or auto-approved) credit note with sequential number' } },
    '/{id}/apply': { post: { summary: 'Apply issued credit note against the source invoice balance' } },
    '/{id}/void': { post: { summary: 'Void an unapplied or draft credit note' } },
    '/{id}/pdf': { get: { summary: 'Render immutable Credit Note PDF snapshot' } }
  }
};
