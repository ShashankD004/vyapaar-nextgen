import { DOMAIN_EVENTS } from '../constants/intelligence.constants.js';

export function createRiskAssessedEvent({ assessment, organizationId }) {
  return {
    specversion: '1.0',
    id: assessment.id,
    source: '/vyapaar/intelligence',
    type: DOMAIN_EVENTS.RISK_ASSESSED,
    time: new Date().toISOString(),
    datacontenttype: 'application/json',
    data: {
      assessmentId: assessment.id,
      invoiceId: assessment.invoice_id,
      riskScore: assessment.risk_score,
      riskBand: assessment.risk_band,
      organizationId
    }
  };
}

export function createForecastGeneratedEvent({ forecast, organizationId }) {
  return {
    specversion: '1.0',
    id: forecast.id,
    source: '/vyapaar/intelligence',
    type: DOMAIN_EVENTS.FORECAST_GENERATED,
    time: new Date().toISOString(),
    datacontenttype: 'application/json',
    data: {
      forecastId: forecast.id,
      period: forecast.forecast_period,
      expectedForecast: forecast.expected_forecast,
      currency: forecast.currency,
      organizationId
    }
  };
}
