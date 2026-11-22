export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN — Payments Microservice API',
    version: '1.0.0',
    description:
      'Enterprise B2B Payments, Multi-Invoice Allocation, Exact Decimal Reversals, and Refund Lifecycle Management'
  },
  servers: [
    { url: '/api/v1/payments', description: 'Internal / Gateway Routed API Prefix' }
  ],
  paths: {
    '/': {
      post: {
        summary: 'Record new payment',
        operationId: 'recordPayment',
        responses: { '201': { description: 'Payment recorded successfully' } }
      },
      get: {
        summary: 'List payments',
        operationId: 'listPayments',
        responses: { '200': { description: 'Paginated list of payments' } }
      }
    },
    '/{id}': {
      get: {
        summary: 'Get payment by ID',
        operationId: 'getPaymentById',
        responses: { '200': { description: 'Payment details with allocations and activities' } }
      }
    },
    '/{id}/allocations': {
      post: {
        summary: 'Allocate payment across invoices',
        operationId: 'allocatePayment',
        responses: { '200': { description: 'Payment allocated successfully' } }
      }
    },
    '/{id}/reverse': {
      post: {
        summary: 'Reverse payment',
        operationId: 'reversePayment',
        responses: { '200': { description: 'Payment reversed successfully' } }
      }
    },
    '/{id}/refund': {
      post: {
        summary: 'Record refund',
        operationId: 'recordRefund',
        responses: { '200': { description: 'Refund recorded successfully' } }
      }
    },
    '/{id}/receipt': {
      get: {
        summary: 'Get printable payment receipt',
        operationId: 'getPaymentReceipt',
        responses: { '200': { description: 'Structured receipt object' } }
      }
    }
  }
};
