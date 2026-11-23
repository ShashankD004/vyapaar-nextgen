import { Router } from 'express';
import { ForecastController } from '../controllers/forecast.controller.js';
import { requirePermission } from '../middleware/authorization.js';
import { validateBody, simulationSchema } from '../validators/intelligence.validator.js';

export const forecastRoutes = Router();

forecastRoutes.get('/', requirePermission('intelligence.read'), ForecastController.getForecast);
forecastRoutes.post('/', requirePermission('intelligence.forecasts.manage'), ForecastController.generateForecast);
forecastRoutes.post('/simulate', requirePermission('intelligence.forecasts.manage'), validateBody(simulationSchema), ForecastController.simulate);
