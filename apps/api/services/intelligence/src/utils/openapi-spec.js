export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN — Cash Recovery Copilot & Intelligence Microservice API',
    version: '0.1.0',
    description: 'Enterprise AI-powered risk scoring, cash recovery forecasting, what-if simulator, and conversational copilot grounded in financial operations data.'
  },
  paths: {
    '/health': {
      get: {
        summary: 'Liveness health check',
        responses: { '200': { description: 'Service operational' } }
      }
    },
    '/ready': {
      get: {
        summary: 'Readiness database check',
        responses: { '200': { description: 'Database connected and ready' } }
      }
    },
    '/api/v1/intelligence/risk': {
      post: {
        summary: 'Assess invoice delinquency risk',
        responses: { '200': { description: 'Risk assessment result' } }
      },
      get: {
        summary: 'List risk assessments',
        responses: { '200': { description: 'List of risk assessments' } }
      }
    },
    '/api/v1/intelligence/forecasts': {
      get: {
        summary: 'Get latest cash recovery forecast',
        responses: { '200': { description: 'Recovery forecast' } }
      }
    },
    '/api/v1/intelligence/forecasts/simulate': {
      post: {
        summary: 'Run what-if scenario simulation',
        responses: { '200': { description: 'Scenario simulation projection' } }
      }
    },
    '/api/v1/intelligence/copilot/inquire': {
      post: {
        summary: 'Ask Cash Recovery Copilot a grounded question',
        responses: { '200': { description: 'Grounded response with actionable follow-ups' } }
      }
    }
  }
};
