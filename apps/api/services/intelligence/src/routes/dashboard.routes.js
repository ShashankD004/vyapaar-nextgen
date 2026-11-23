import { Router } from 'express';
import { DashboardController } from '../controllers/dashboard.controller.js';
import { requirePermission } from '../middleware/authorization.js';

export const dashboardRoutes = Router();

dashboardRoutes.get('/', requirePermission('intelligence.read'), DashboardController.getDashboardMetrics);
