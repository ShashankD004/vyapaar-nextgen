import { Router } from 'express';
import { SERVICE_REGISTRY } from '../config/services.js';

export const apiV1Router = Router();

/**
 * GET /api/v1
 * Returns API v1 directory and metadata.
 */
apiV1Router.get('/', (req, res) => {
  // Only surface services that are actually enabled/registered
  const activeServices = Object.values(SERVICE_REGISTRY)
    .filter((svc) => svc.enabled)
    .map((svc) => ({
      name: svc.name,
      prefix: svc.routePrefix
    }));

  res.status(200).json({
    name: 'Vyapaar NextGEN API',
    version: 'v1',
    status: 'operational',
    documentation: '/api/v1/docs',
    correlationId: req.correlationId,
    activeServicesCount: activeServices.length,
    services: activeServices,
    note: 'Module 1: API Gateway active. Business microservices will be registered sequentially in subsequent modules.'
  });
});
