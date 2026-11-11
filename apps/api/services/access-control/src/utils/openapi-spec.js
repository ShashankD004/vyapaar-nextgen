import { config } from '../config/env.js';

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN — Access Control Service',
    version: config.version,
    description: 'Enterprise Role-Based Access Control (RBAC), Granular Permissions, and Dynamic Tenant Authorization Engine.',
    contact: {
      name: 'Vyapaar Architecture Team'
    }
  },
  servers: [
    {
      url: `http://localhost:${config.port}`,
      description: 'Internal Access Control Service'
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
    '/api/v1/access-control/permissions': {
      get: {
        summary: 'List Granular System Permissions',
        tags: ['Permissions'],
        security: [{ BearerAuth: [] }],
        responses: {
          '200': { description: 'Complete catalogue of granular permissions' }
        }
      }
    },
    '/api/v1/access-control/roles': {
      get: {
        summary: 'List roles available in current organization context',
        tags: ['Roles'],
        security: [{ BearerAuth: [] }],
        parameters: [
          {
            name: 'type',
            in: 'query',
            schema: { type: 'string', enum: ['system', 'custom'] },
            description: 'Filter by role type'
          }
        ],
        responses: {
          '200': { description: 'List of roles' }
        }
      },
      post: {
        summary: 'Create custom tenant role with permissions',
        tags: ['Roles'],
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'permissions'],
                properties: {
                  name: { type: 'string', example: 'Auditor' },
                  description: { type: 'string', example: 'Read-only access to financial records' },
                  permissions: {
                    type: 'array',
                    items: { type: 'string' },
                    example: ['invoices.read', 'payments.read', 'reconciliation.read', 'reports.read']
                  }
                }
              }
            }
          }
        },
        responses: {
          '201': { description: 'Custom role created successfully' }
        }
      }
    },
    '/api/v1/access-control/roles/{roleId}': {
      get: {
        summary: 'Get role details with assigned permissions',
        tags: ['Roles'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'roleId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
        ],
        responses: {
          '200': { description: 'Role details with permissions' }
        }
      },
      patch: {
        summary: 'Update custom role metadata',
        tags: ['Roles'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'roleId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
        ],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  description: { type: 'string' }
                }
              }
            }
          }
        },
        responses: {
          '200': { description: 'Custom role updated successfully' }
        }
      },
      delete: {
        summary: 'Archive custom role',
        tags: ['Roles'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'roleId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
        ],
        responses: {
          '200': { description: 'Custom role archived successfully' }
        }
      }
    },
    '/api/v1/access-control/roles/{roleId}/permissions': {
      put: {
        summary: 'Replace permission set for a custom role',
        tags: ['Roles'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'roleId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['permissions'],
                properties: {
                  permissions: {
                    type: 'array',
                    items: { type: 'string' }
                  }
                }
              }
            }
          }
        },
        responses: {
          '200': { description: 'Role permissions replaced' }
        }
      }
    },
    '/api/v1/access-control/assignments': {
      post: {
        summary: 'Assign role to a user in the organization',
        tags: ['Assignments'],
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['userId', 'roleId'],
                properties: {
                  userId: { type: 'string', format: 'uuid' },
                  roleId: { type: 'string', format: 'uuid' }
                }
              }
            }
          }
        },
        responses: {
          '201': { description: 'Role assigned successfully' }
        }
      }
    },
    '/api/v1/access-control/assignments/{assignmentId}': {
      delete: {
        summary: 'Revoke a user role assignment',
        tags: ['Assignments'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'assignmentId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
        ],
        responses: {
          '200': { description: 'Role assignment revoked' }
        }
      }
    },
    '/api/v1/access-control/assignments/user/{userId}': {
      get: {
        summary: 'List role assignments for a user',
        tags: ['Assignments'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'userId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }
        ],
        responses: {
          '200': { description: 'User roles retrieved' }
        }
      }
    },
    '/api/v1/access-control/me/permissions': {
      get: {
        summary: 'Get current user effective permissions in active organization',
        tags: ['Authorization'],
        security: [{ BearerAuth: [] }],
        responses: {
          '200': { description: 'List of effective permissions and assigned roles' }
        }
      }
    },
    '/api/v1/access-control/authorize': {
      post: {
        summary: 'Evaluate permission check dynamically',
        tags: ['Authorization'],
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  permission: { type: 'string' },
                  permissions: { type: 'array', items: { type: 'string' } },
                  mode: { type: 'string', enum: ['all', 'any'], default: 'all' }
                }
              }
            }
          }
        },
        responses: {
          '200': { description: 'Permission evaluation result' }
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
