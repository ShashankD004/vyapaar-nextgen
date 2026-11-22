export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN — Reconciliation Microservice API',
    version: '0.1.0',
    description: 'Enterprise Bank Reconciliation, Statement Parsing, Automatic Matching & Discrepancy Management'
  },
  servers: [
    {
      url: 'http://localhost:4008/api/v1/reconciliation',
      description: 'Local Direct Development Server'
    },
    {
      url: 'http://localhost:4000/api/v1/reconciliation',
      description: 'API Gateway Proxy Route'
    }
  ],
  paths: {
    '/bank-accounts': {
      get: {
        summary: 'List configured tenant bank accounts',
        responses: { '200': { description: 'Bank accounts listing' } }
      },
      post: {
        summary: 'Create and configure a new tenant bank account',
        responses: { '201': { description: 'Bank account configured' } }
      }
    },
    '/statements/inspect': {
      post: {
        summary: 'Inspect statement CSV headers and sample preview rows',
        responses: { '200': { description: 'Header inspection results' } }
      }
    },
    '/statements/upload': {
      post: {
        summary: 'Upload and process a bank statement file (CSV, text)',
        responses: { '201': { description: 'Statement uploaded and parsed' } }
      }
    },
    '/matches/auto': {
      post: {
        summary: 'Run explainable automatic matching engine against recorded payments',
        responses: { '200': { description: 'Auto-matching execution results' } }
      }
    },
    '/matches/manual': {
      post: {
        summary: 'Manually confirm a match link between bank transaction and recorded payment',
        responses: { '201': { description: 'Match confirmed' } }
      }
    },
    '/sessions': {
      get: {
        summary: 'List reconciliation sessions',
        responses: { '200': { description: 'Sessions list' } }
      },
      post: {
        summary: 'Initialize a new reconciliation session',
        responses: { '201': { description: 'Session created' } }
      }
    },
    '/exceptions': {
      get: {
        summary: 'List reconciliation exceptions and discrepancies',
        responses: { '200': { description: 'Exceptions list' } }
      }
    },
    '/reports/summary': {
      get: {
        summary: 'Get real-time reconciliation dashboard summary and KPIs',
        responses: { '200': { description: 'Dashboard metrics' } }
      }
    }
  }
};
