export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN — Notifications Microservice API',
    version: '0.1.0',
    description: 'Enterprise in-app notification center, real-time alert dispatching, recipient resolution, and user delivery preferences.'
  },
  paths: {
    '/health': {
      get: {
        summary: 'Liveness check',
        responses: { '200': { description: 'Service operational' } }
      }
    },
    '/ready': {
      get: {
        summary: 'Readiness check',
        responses: { '200': { description: 'Database operational' } }
      }
    },
    '/api/v1/notifications': {
      get: {
        summary: 'List in-app notifications for authenticated user',
        responses: { '200': { description: 'Paginated notifications list' } }
      },
      post: {
        summary: 'Create in-app notification',
        responses: { '201': { description: 'Notification created' } }
      }
    },
    '/api/v1/notifications/unread-count': {
      get: {
        summary: 'Get unread notification count badge',
        responses: { '200': { description: 'Unread badge count' } }
      }
    },
    '/api/v1/notifications/{id}/read': {
      patch: {
        summary: 'Mark notification as read',
        responses: { '200': { description: 'Notification marked read' } }
      }
    },
    '/api/v1/notifications/mark-all-read': {
      post: {
        summary: 'Mark all unread notifications as read',
        responses: { '200': { description: 'All marked read' } }
      }
    },
    '/api/v1/notifications/{id}/archive': {
      patch: {
        summary: 'Archive notification',
        responses: { '200': { description: 'Notification archived' } }
      }
    },
    '/api/v1/notifications/preferences': {
      get: {
        summary: 'Get user notification preferences',
        responses: { '200': { description: 'Preferences object' } }
      },
      put: {
        summary: 'Update user notification preferences',
        responses: { '200': { description: 'Updated preferences' } }
      }
    }
  }
};
