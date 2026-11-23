import { Router } from 'express';
import { RecommendationController } from '../controllers/recommendation.controller.js';
import { requirePermission } from '../middleware/authorization.js';
import { validateBody, recommendationActionSchema } from '../validators/intelligence.validator.js';

export const recommendationRoutes = Router();

recommendationRoutes.get('/', requirePermission('intelligence.read'), RecommendationController.listRecommendations);
recommendationRoutes.post('/:id/action', requirePermission('intelligence.recommendations.manage'), validateBody(recommendationActionSchema), RecommendationController.actOnRecommendation);
