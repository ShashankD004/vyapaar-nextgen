import { RecommendationService } from '../services/recommendation.service.js';

export const RecommendationController = {
  async listRecommendations(req, res, next) {
    try {
      const { status, limit } = req.query;
      const records = await RecommendationService.listRecommendations(req.organizationId, {
        status,
        limit: limit ? parseInt(limit, 10) : 50
      });
      res.status(200).json({ success: true, data: records });
    } catch (err) {
      next(err);
    }
  },

  async actOnRecommendation(req, res, next) {
    try {
      const { action } = req.body;
      const result = await RecommendationService.actOnRecommendation(
        req.organizationId,
        req.params.id,
        {
          action,
          actedBy: req.user?.id || req.user?.userId
        }
      );
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
};
