import { config } from '../config/index.js';

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN — API Gateway',
    version: config.version,
    description: 'Central API Gateway and Edge Routing Service for the Vyapaar NextGEN Enterprise Platform.',
    contact: {
      name: 'Vyapaar Architecture Team'
    }
  },
  servers: [
    {
      url: `http://localhost:${config.port}`,
      description: 'Local Development Gateway'
    }
  ],
  paths: {
    '/health': {
      get: {
        summary: 'Service Liveness Health Check',
        description: 'Returns the health and operational status of the API Gateway process.',
        tags: ['System'],
        responses: {
          '200': {
            description: 'Gateway is healthy and operational.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', example: 'ok' },
                    service: { type: 'string', example: 'api-gateway' },
                    version: { type: 'string', example: '0.1.0' },
                    timestamp: { type: 'string', format: 'date-time' }
                  }
                }
              }
            }
          }
        }
      }
    },
    '/ready': {
      get: {
        summary: 'Service Readiness Check',
        description: 'Validates runtime dependencies and memory thresholds to confirm readiness for traffic.',
        tags: ['System'],
        responses: {
          '200': {
            description: 'Gateway is ready to accept traffic.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', example: 'ready' },
                    service: { type: 'string', example: 'api-gateway' },
                    version: { type: 'string', example: '0.1.0' },
                    timestamp: { type: 'string', format: 'date-time' },
                    checks: { type: 'object' }
                  }
                }
              }
            }
          },
          '503': {
            description: 'Gateway is not ready to receive traffic.'
          }
        }
      }
    },
    '/api/v1': {
      get: {
        summary: 'API Version 1 Information',
        description: 'Returns version metadata, active routes, and documentation links.',
        tags: ['API v1'],
        responses: {
          '200': {
            description: 'API v1 directory information.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    name: { type: 'string', example: 'Vyapaar NextGEN API' },
                    version: { type: 'string', example: 'v1' },
                    status: { type: 'string', example: 'operational' },
                    documentation: { type: 'string', example: '/api/v1/docs' }
                  }
                }
              }
            }
          }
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
        description: 'Pass the JWT issued by the Auth Service (Module 1+)'
      }
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'NOT_FOUND' },
              message: { type: 'string', example: 'Resource not found' },
              statusCode: { type: 'integer', example: 404 },
              details: { type: 'object', nullable: true },
              timestamp: { type: 'string', format: 'date-time' },
              correlationId: { type: 'string', example: '0bf7677f-1d48-4cb3-a550-e4ea6c28fdb7' }
            }
          }
        }
      }
    }
  }
};
