import { Router } from 'express';
import { healthRoutes } from './health.routes.js';
import { riskRoutes } from './risk.routes.js';
import { forecastRoutes } from './forecast.routes.js';
import { recommendationRoutes } from './recommendation.routes.js';
import { copilotRoutes } from './copilot.routes.js';
import { dashboardRoutes } from './dashboard.routes.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { openApiSpec } from '../utils/openapi-spec.js';

export const mainRouter = Router();

// Unauthenticated health & docs
mainRouter.use('/', healthRoutes);
mainRouter.get('/docs/openapi.json', (req, res) => {
  res.status(200).json(openApiSpec);
});

// Authenticated sub-routers
mainRouter.use('/risk', authenticate, organizationContext, riskRoutes);
mainRouter.use('/forecasts', authenticate, organizationContext, forecastRoutes);
mainRouter.use('/recommendations', authenticate, organizationContext, recommendationRoutes);
mainRouter.use('/copilot', authenticate, organizationContext, copilotRoutes);
mainRouter.use('/dashboard', authenticate, organizationContext, dashboardRoutes);
