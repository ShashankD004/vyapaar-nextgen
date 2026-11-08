import { config } from '../config/env.js';

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN — Organizations Service',
    version: config.version,
    description: 'Multi-Tenant Organization, Membership, and Invitation Management Service.',
    contact: {
      name: 'Vyapaar Architecture Team'
    }
  },
  servers: [
    {
      url: `http://localhost:${config.port}`,
      description: 'Internal Organizations Service'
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
          '200': { description: 'Service is operational' }
        }
      }
    },
    '/api/v1/organizations': {
      post: {
        summary: 'Create a new organization',
        tags: ['Organizations'],
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name'],
                properties: {
                  name: { type: 'string', example: 'ABC Technologies' },
                  legalName: { type: 'string', example: 'ABC Technologies Private Limited' },
                  organizationCode: { type: 'string', example: 'abc-tech' },
                  businessEmail: { type: 'string', format: 'email' },
                  businessPhone: { type: 'string' },
                  website: { type: 'string' },
                  gstin: { type: 'string' },
                  country: { type: 'string', default: 'IN' }
                }
              }
            }
          }
        },
        responses: {
          '201': { description: 'Organization created successfully' }
        }
      },
      get: {
        summary: 'List organizations where user has active membership',
        tags: ['Organizations'],
        security: [{ BearerAuth: [] }],
        responses: {
          '200': { description: 'List of user organizations' }
        }
      }
    },
    '/api/v1/organizations/{id}': {
      get: {
        summary: 'Get organization details',
        tags: ['Organizations'],
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          '200': { description: 'Organization details' }
        }
      },
      patch: {
        summary: 'Update organization details',
        tags: ['Organizations'],
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          '200': { description: 'Organization updated' }
        }
      }
    },
    '/api/v1/invitations/accept': {
      post: {
        summary: 'Accept an organization invitation',
        tags: ['Invitations'],
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['token'],
                properties: {
                  token: { type: 'string', example: 'invitation-secret-token' }
                }
              }
            }
          }
        },
        responses: {
          '200': { description: 'Invitation accepted and membership created' }
        }
      }
    }
  },
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT'
      }
    }
  }
};

