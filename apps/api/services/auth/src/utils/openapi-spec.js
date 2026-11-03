export const authOpenApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN — Authentication Microservice API',
    version: '0.1.0',
    description: 'Autonomous microservice managing identity, JWT issuance, refresh-token rotation, and session lifecycles.'
  },
  paths: {
    '/health': {
      get: {
        summary: 'Auth Service Liveness Health Check',
        tags: ['System'],
        responses: { '200': { description: 'Service is operational' } }
      }
    },
    '/api/v1/auth/register': {
      post: {
        summary: 'Register a new user account',
        tags: ['Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['firstName', 'lastName', 'email', 'password'],
                properties: {
                  firstName: { type: 'string', example: 'Shashank' },
                  lastName: { type: 'string', example: 'D' },
                  email: { type: 'string', format: 'email', example: 'shashank@example.com' },
                  password: { type: 'string', format: 'password', example: 'StrongPassword123!' }
                }
              }
            }
          }
        },
        responses: {
          '201': { description: 'User registered successfully' },
          '400': { description: 'Validation failed' },
          '409': { description: 'Account already exists' }
        }
      }
    },
    '/api/v1/auth/verify-email': {
      post: {
        summary: 'Verify account email address',
        tags: ['Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['token'],
                properties: {
                  token: { type: 'string', example: '6f7a...32' }
                }
              }
            }
          }
        },
        responses: {
          '200': { description: 'Email verified successfully' },
          '400': { description: 'Invalid or expired verification token' }
        }
      }
    },
    '/api/v1/auth/login': {
      post: {
        summary: 'Authenticate credentials and issue JWT + refresh token',
        tags: ['Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email', example: 'shashank@example.com' },
                  password: { type: 'string', format: 'password', example: 'StrongPassword123!' }
                }
              }
            }
          }
        },
        responses: {
          '200': { description: 'Login successful' },
          '401': { description: 'Invalid email or password' }
        }
      }
    },
    '/api/v1/auth/refresh': {
      post: {
        summary: 'Rotate refresh token and issue new access token',
        tags: ['Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['refreshToken'],
                properties: {
                  refreshToken: { type: 'string' }
                }
              }
            }
          }
        },
        responses: {
          '200': { description: 'Tokens refreshed' },
          '401': { description: 'Invalid token or reuse detected' }
        }
      }
    },
    '/api/v1/auth/logout': {
      post: {
        summary: 'Revoke active refresh session',
        tags: ['Authentication'],
        responses: { '200': { description: 'Logged out successfully' } }
      }
    },
    '/api/v1/auth/logout-all': {
      post: {
        summary: 'Revoke all sessions for authenticated user',
        tags: ['Authentication'],
        security: [{ BearerAuth: [] }],
        responses: { '200': { description: 'All sessions revoked' } }
      }
    },
    '/api/v1/auth/me': {
      get: {
        summary: 'Get current user profile',
        tags: ['Authentication'],
        security: [{ BearerAuth: [] }],
        responses: {
          '200': { description: 'User profile retrieved' },
          '401': { description: 'Unauthorized' }
        }
      }
    },
    '/api/v1/auth/forgot-password': {
      post: {
        summary: 'Request password reset email',
        tags: ['Authentication'],
        responses: { '200': { description: 'Generic confirmation response' } }
      }
    },
    '/api/v1/auth/reset-password': {
      post: {
        summary: 'Reset password and revoke active sessions',
        tags: ['Authentication'],
        responses: {
          '200': { description: 'Password reset successfully' },
          '400': { description: 'Invalid or expired reset token' }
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

