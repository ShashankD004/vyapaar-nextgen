import {
  InvoiceRiskAssessment,
  IntelligenceRecommendation,
  RecoveryForecast
} from '../models/index.js';

export const DashboardController = {
  async getDashboardMetrics(req, res, next) {
    try {
      const orgId = req.organizationId;

      const [assessments, pendingRecs, latestForecast] = await Promise.all([
        InvoiceRiskAssessment.findAll({
          where: { organization_id: orgId },
          order: [['risk_score', 'DESC']]
        }),
        IntelligenceRecommendation.count({
          where: { organization_id: orgId, status: 'pending' }
        }),
        RecoveryForecast.findOne({
          where: { organization_id: orgId },
          order: [['generated_at', 'DESC']]
        })
      ]);

      const totalAssessed = assessments.length;
      const criticalCount = assessments.filter((a) => a.risk_band === 'critical').length;
      const highCount = assessments.filter((a) => a.risk_band === 'high').length;
      const avgScore = totalAssessed > 0
        ? Math.round(assessments.reduce((sum, a) => sum + a.risk_score, 0) / totalAssessed)
        : 0;

      res.status(200).json({
        success: true,
        data: {
          kpis: {
            totalAssessedInvoices: totalAssessed,
            criticalRiskInvoicesCount: criticalCount,
            highRiskInvoicesCount: highCount,
            averagePortfolioRiskScore: avgScore,
            pendingRecommendationsCount: pendingRecs,
            expectedWeeklyRecovery: latestForecast?.expected_forecast || '0.00',
            promisedWeeklyRecovery: latestForecast?.promised_amount || '0.00',
            confidenceScore: latestForecast?.confidence_score || 85.0
          },
          topRiskInvoices: assessments.slice(0, 5),
          latestForecast
        }
      });
    } catch (err) {
      next(err);
    }
  }
};
