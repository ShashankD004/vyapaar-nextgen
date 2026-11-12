export const invoiceOpenApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN Invoices Microservice API',
    version: '1.0.0',
    description:
      'Multi-tenant B2B Invoices Microservice supporting invoice draft lifecycle, exact BigInt decimal GST/discount calculation, concurrency-safe sequential INV-XXXXXX numbering, immutable customer/product snapshots on issuance, controlled void/revision workflows, PDF generation, and CloudEvents outbox publishing.'
  },
  servers: [
    { url: '/api/v1/invoices', description: 'Invoices Service via Gateway' },
    { url: 'http://localhost:4006/api/v1/invoices', description: 'Direct Invoices Service' }
  ],
  paths: {
    '/': {
      get: { summary: 'List invoices with search, status/customer/date/overdue filtering, and pagination' },
      post: { summary: 'Create an invoice draft with exact decimal calculations' }
    },
    '/stats': {
      get: { summary: 'Get real invoice counts and billed/outstanding/overdue amounts' }
    },
    '/{id}': {
      get: { summary: 'Get complete invoice with line items, GST tax snapshots, and status history' },
      patch: { summary: 'Update a draft invoice (rejected for issued/paid/voided invoices)' }
    },
    '/{id}/issue': {
      post: { summary: 'Assign sequential INV-XXXXXX number, lock snapshots, set balance due, and emit invoice.issued.v1' }
    },
    '/{id}/void': {
      post: { summary: 'Void an unpaid draft or issued invoice with mandatory reason' }
    },
    '/{id}/revise': {
      post: { summary: 'Create a new draft referencing this invoice for controlled corrections' }
    },
    '/{id}/pdf': {
      get: { summary: 'Render printable B2B tax invoice PDF document' }
    },
    '/{id}/activity': {
      get: { summary: 'List invoice audit activity timeline' }
    }
  }
};
