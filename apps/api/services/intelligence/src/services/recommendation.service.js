import { IntelligenceRecommendation, OutboxEvent } from '../models/index.js';
import { NotFoundError, BadRequestError } from '@vyapaar/shared';
import { DOMAIN_EVENTS, ROUTING_KEYS, RECOMMENDATION_STATUSES } from '../constants/intelligence.constants.js';

export const RecommendationService = {
  async listRecommendations(organizationId, { status = 'pending', limit = 50 } = {}) {
    const where = { organization_id: organizationId };
    if (status) where.status = status;

    return IntelligenceRecommendation.findAll({
      where,
      limit,
      order: [['priority', 'ASC'], ['created_at', 'DESC']]
    });
  },

  async actOnRecommendation(organizationId, recommendationId, { action, actedBy }) {
    const validActions = [
      RECOMMENDATION_STATUSES.ACCEPTED,
      RECOMMENDATION_STATUSES.DISMISSED,
      RECOMMENDATION_STATUSES.DEFERRED,
      RECOMMENDATION_STATUSES.COMPLETED
    ];

    if (!validActions.includes(action)) {
      throw new BadRequestError(`Invalid recommendation action: ${action}`);
    }

    const rec = await IntelligenceRecommendation.findOne({
      where: { organization_id: organizationId, id: recommendationId }
    });

    if (!rec) {
      throw new NotFoundError('Recommendation not found');
    }

    await rec.update({
      status: action,
      acted_by: actedBy,
      acted_at: new Date()
    });

    await OutboxEvent.create({
      organization_id: organizationId,
      event_type: DOMAIN_EVENTS.RECOMMENDATION_ACTED,
      routing_key: ROUTING_KEYS.RECOMMENDATION_ACTED,
      aggregate_type: 'intelligence_recommendation',
      aggregate_id: rec.id,
      payload: {
        specversion: '1.0',
        id: rec.id,
        source: '/vyapaar/intelligence',
        type: DOMAIN_EVENTS.RECOMMENDATION_ACTED,
        time: new Date().toISOString(),
        datacontenttype: 'application/json',
        data: {
          recommendationId: rec.id,
          action,
          actedBy,
          organizationId
        }
      }
    });

    return rec;
  }
};
