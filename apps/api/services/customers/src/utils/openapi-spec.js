import { config } from '../config/env.js';

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN — Customers Service',
    version: config.version,
    description: 'Enterprise Customer Master Data Management (MDM), Contact Directory, Multi-Address Registry, Credit Policy, and Audit Timeline.',
    contact: {
      name: 'Vyapaar Architecture Team'
    }
  },
  servers: [
    {
      url: `http://localhost:${config.port}`,
      description: 'Internal Customers Service'
    },
    {
      url: 'http://localhost:4000',
      description: 'API Gateway Proxy'
    }
  ],
  paths: {
    '/health': {
      get: {
        summary: 'Service Health Check',
        tags: ['System'],
        responses: {
          '200': { description: 'Service is healthy and operational' }
        }
      }
    },
    '/api/v1/customers/stats/dashboard': {
      get: {
        summary: 'Customer Master Dashboard Statistics',
        tags: ['Analytics'],
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'x-organization-id', in: 'header', required: true, schema: { type: 'string' } }],
        responses: {
          '200': { description: 'Aggregated counts of total, active, inactive, archived, and customer types' }
        }
      }
    },
    '/api/v1/customers/duplicates/check': {
      post: {
        summary: 'Duplicate Customer Detection Engine',
        tags: ['Validation'],
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'x-organization-id', in: 'header', required: true, schema: { type: 'string' } }],
        responses: {
          '200': { description: 'Graded duplicate match report with confidence score' }
        }
      }
    },
    '/api/v1/customers/bulk': {
      post: {
        summary: 'Bulk Customer Ingestion (up to 100 per batch)',
        tags: ['Bulk Operations'],
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'x-organization-id', in: 'header', required: true, schema: { type: 'string' } }],
        responses: {
          '200': { description: 'Bulk ingestion summary including created and failed items' }
        }
      }
    },
    '/api/v1/customers/tags': {
      get: {
        summary: 'List Master Tags in Organization',
        tags: ['Tags'],
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'x-organization-id', in: 'header', required: true, schema: { type: 'string' } }],
        responses: {
          '200': { description: 'List of unique customer tags' }
        }
      },
      post: {
        summary: 'Create Master Tag',
        tags: ['Tags'],
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'x-organization-id', in: 'header', required: true, schema: { type: 'string' } }],
        responses: {
          '201': { description: 'Tag created' }
        }
      }
    },
    '/api/v1/customers': {
      get: {
        summary: 'List Customers with Filtering, Search & Pagination',
        tags: ['Customers'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'x-organization-id', in: 'header', required: true, schema: { type: 'string' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['active', 'inactive', 'archived'] } },
          { name: 'customer_type', in: 'query', schema: { type: 'string', enum: ['business', 'individual'] } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } }
        ],
        responses: {
          '200': { description: 'Paginated customer list with primary contact, addresses, and tags' }
        }
      },
      post: {
        summary: 'Create Customer Record',
        tags: ['Customers'],
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'x-organization-id', in: 'header', required: true, schema: { type: 'string' } }],
        responses: {
          '201': { description: 'Customer created with auto-generated code and initial contacts/addresses' }
        }
      }
    },
    '/api/v1/customers/{id}': {
      get: {
        summary: 'Get Customer Details by ID',
        tags: ['Customers'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'x-organization-id', in: 'header', required: true, schema: { type: 'string' } },
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
        ],
        responses: {
          '200': { description: 'Comprehensive customer record with contacts, addresses, tags, and notes' },
          '404': { description: 'Customer not found' }
        }
      },
      patch: {
        summary: 'Update Customer Record',
        tags: ['Customers'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'x-organization-id', in: 'header', required: true, schema: { type: 'string' } },
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
        ],
        responses: {
          '200': { description: 'Customer updated successfully' },
          '404': { description: 'Customer not found' }
        }
      },
      put: {
        summary: 'Update Customer Record',
        tags: ['Customers'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'x-organization-id', in: 'header', required: true, schema: { type: 'string' } },
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
        ],
        responses: {
          '200': { description: 'Customer updated successfully' },
          '404': { description: 'Customer not found' }
        }
      },
      delete: {
        summary: 'Archive Customer Record',
        tags: ['Customers'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'x-organization-id', in: 'header', required: true, schema: { type: 'string' } },
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
        ],
        responses: {
          '200': { description: 'Customer archived' }
        }
      }
    },
    '/api/v1/customers/{id}/restore': {
      post: {
        summary: 'Restore Archived Customer Record',
        tags: ['Customers'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'x-organization-id', in: 'header', required: true, schema: { type: 'string' } },
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
        ],
        responses: {
          '200': { description: 'Customer restored to active status' }
        }
      }
    },
    '/api/v1/customers/{id}/credit-terms': {
      get: {
        summary: 'Get Customer Credit Terms & Policies',
        tags: ['Credit Policy'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'x-organization-id', in: 'header', required: true, schema: { type: 'string' } },
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
        ],
        responses: {
          '200': { description: 'Customer credit limit, currency, and payment terms' }
        }
      },
      put: {
        summary: 'Update Customer Credit Terms & Policies',
        tags: ['Credit Policy'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'x-organization-id', in: 'header', required: true, schema: { type: 'string' } },
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
        ],
        responses: {
          '200': { description: 'Customer credit terms updated' }
        }
      }
    },
    '/api/v1/customers/{id}/activity': {
      get: {
        summary: 'Get Immutable Customer Audit Activity Timeline',
        tags: ['Audit & Activities'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'x-organization-id', in: 'header', required: true, schema: { type: 'string' } },
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
        ],
        responses: {
          '200': { description: 'Ordered timeline of state changes, contacts, credit limits, and notes' }
        }
      }
    }
  },
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'HMAC-SHA256 JWT access token issued by Auth Service'
      }
    }
  }
};
