export const invoiceOpenApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN Invoices Microservice API',
    version: '1.0.0',
    description:
      'Multi-tenant B2B Invoices Microservice supporting invoice draft lifecycle, exact BigInt fixed-point decimal GST/discount calculation with ISO currency precision, concurrency-safe sequential numbering, immutable customer/product snapshots on issuance, controlled void/revision workflows, PDF 1.4 rendering, and CloudEvents outbox publishing.'
  },
  servers: [
    { url: '/api/v1/invoices', description: 'Invoices Service via Gateway' },
    { url: 'http://localhost:4006/api/v1/invoices', description: 'Direct Invoices Service' }
  ],
  paths: {
    '/': {
      get: { summary: 'List invoices with search, status/customer/currency/date/overdue filtering, and pagination' },
      post: { summary: 'Create an invoice draft with exact decimal calculations' }
    },
    '/summary': {
      get: { summary: 'Get real invoice counts and billed/outstanding/overdue amounts (not cash receipts)' }
    },
    '/stats': {
      get: { summary: 'Alias for /summary financial KPI counts and totals' }
    },
    '/search': {
      get: { summary: 'Search invoice numbers, draft references, PO numbers, and customer names' }
    },
    '/numbering-config': {
      get: { summary: 'Retrieve organization invoice numbering configuration' },
      put: { summary: 'Configure organization prefix, format ({PREFIX}, {FY}, {YYYY}, {SEQ}), padding, and reset policy' }
    },
    '/{id}': {
      get: { summary: 'Get complete invoice with line items, GST tax snapshots, and status history' },
      put: { summary: 'Update a draft invoice (rejected with 409 for issued/paid/voided invoices)' },
      patch: { summary: 'Partially update a draft invoice (rejected with 409 for issued/paid/voided invoices)' },
      delete: { summary: 'Delete an unissued draft invoice (never permitted for issued invoices)' }
    },
    '/{id}/preview': {
      get: { summary: 'Generate a structured draft or tax invoice preview without mutating or issuing' }
    },
    '/{id}/issue': {
      post: { summary: 'Assign sequential invoice number, lock snapshots, set balance due, and emit invoice.issued.v1' }
    },
    '/{id}/void': {
      post: { summary: 'Void an unpaid draft or issued invoice with mandatory reason' }
    },
    '/{id}/revise': {
      post: { summary: 'Create a new draft referencing this invoice for controlled corrections' }
    },
    '/{id}/pdf': {
      get: { summary: 'Render printable B2B tax invoice PDF document from stored snapshots' }
    },
    '/{id}/history': {
      get: { summary: 'Retrieve combined status transitions and chronological invoice activity history' }
    },
    '/{id}/activity': {
      get: { summary: 'List paginated invoice audit activity timeline' }
    }
  }
};
