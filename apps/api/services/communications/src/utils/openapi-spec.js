export function getOpenApiSpec() {
  return {
    openapi: '3.0.3',
    info: {
      title: 'Vyapaar NextGEN — Communications Microservice API',
      version: '0.1.0',
      description: 'Multi-Channel Customer & Business Communications Microservice (Email, SMS, WhatsApp)'
    },
    servers: [
      {
        url: 'http://localhost:4010',
        description: 'Direct microservice port'
      },
      {
        url: 'http://localhost:4000/api/v1/communications',
        description: 'Via API Gateway'
      }
    ],
    paths: {
      '/messages': {
        post: {
          summary: 'Submit a communication request',
          operationId: 'sendMessage'
        },
        get: {
          summary: 'List communication requests',
          operationId: 'listMessages'
        }
      },
      '/messages/{id}': {
        get: {
          summary: 'Get communication request detail',
          operationId: 'getMessage'
        }
      },
      '/messages/{id}/cancel': {
        post: {
          summary: 'Cancel a pending or scheduled communication',
          operationId: 'cancelMessage'
        }
      },
      '/messages/{id}/retry': {
        post: {
          summary: 'Retry a failed communication',
          operationId: 'retryMessage'
        }
      },
      '/templates': {
        post: {
          summary: 'Create a message template',
          operationId: 'createTemplate'
        },
        get: {
          summary: 'List message templates',
          operationId: 'listTemplates'
        }
      },
      '/preferences/{customerId}': {
        get: {
          summary: 'Get customer communication preferences',
          operationId: 'getCustomerPreferences'
        }
      },
      '/webhooks/{provider}': {
        post: {
          summary: 'Receive provider delivery callback',
          operationId: 'handleProviderWebhook'
        }
      },
      '/dashboard': {
        get: {
          summary: 'Get communications dashboard metrics',
          operationId: 'getDashboardMetrics'
        }
      }
    }
  };
}
