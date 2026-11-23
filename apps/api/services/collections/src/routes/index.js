import { Router } from 'express';
import { caseRoutes } from './case.routes.js';
import { taskRoutes } from './task.routes.js';
import { promiseRoutes } from './promise.routes.js';
import { disputeRoutes } from './dispute.routes.js';
import { ruleRoutes } from './rule.routes.js';
import { analyticsRoutes } from './analytics.routes.js';
import { healthRoutes } from './health.routes.js';

export const apiRouter = Router();

apiRouter.use('/', healthRoutes);
apiRouter.use('/cases', caseRoutes);
apiRouter.use('/tasks', taskRoutes);
apiRouter.use('/promises', promiseRoutes);
apiRouter.use('/disputes', disputeRoutes);
apiRouter.use('/rules', ruleRoutes);
apiRouter.use('/analytics', analyticsRoutes);

// Convenience aliases for analytics and dashboard endpoints
apiRouter.use('/', analyticsRoutes);
