import { Router } from 'express';
import { AnalyticsController } from '../controllers/analytics.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';

export const analyticsRoutes = Router();

analyticsRoutes.use(authenticate, organizationContext);

analyticsRoutes.get('/dashboard', requirePermission(['collections.reports.view', 'collections.read']), AnalyticsController.getDashboard);
analyticsRoutes.get('/aging', requirePermission(['collections.reports.view', 'collections.read']), AnalyticsController.getAging);
analyticsRoutes.post('/priorities/calculate', requirePermission('collections.read'), AnalyticsController.calculatePriorities);
