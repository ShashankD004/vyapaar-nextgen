import { RecoveryForecast, OutboxEvent } from '../models/index.js';
import { generateCashRecoveryForecast } from '../engines/forecasting.engine.js';
import { simulateCashRecoveryScenario } from '../engines/simulator.engine.js';
import { UpstreamClientService } from './upstream-client.service.js';
import { DOMAIN_EVENTS, ROUTING_KEYS } from '../constants/intelligence.constants.js';

export const ForecastService = {
  async generateForecast(organizationId, { period = 'weekly', currency = 'INR' } = {}) {
    const invoices = await UpstreamClientService.fetchInvoices(organizationId);
    const promises = await UpstreamClientService.fetchPromises(organizationId);

    const forecast = generateCashRecoveryForecast({
      invoices,
      promises,
      period,
      currency
    });

    const record = await RecoveryForecast.create({
      organization_id: organizationId,
      forecast_period: forecast.forecastPeriod,
      forecast_date: forecast.forecastDate,
      currency: forecast.currency,
      actual_recovered: forecast.actualRecovered,
      conservative_forecast: forecast.conservativeForecast,
      expected_forecast: forecast.expectedForecast,
      optimistic_forecast: forecast.optimisticForecast,
      promised_amount: forecast.promisedAmount,
      confidence_score: forecast.confidenceScore,
      factors: forecast.factors,
      generated_at: new Date()
    });

    await OutboxEvent.create({
      organization_id: organizationId,
      event_type: DOMAIN_EVENTS.FORECAST_GENERATED,
      routing_key: ROUTING_KEYS.FORECAST_GENERATED,
      aggregate_type: 'recovery_forecast',
      aggregate_id: record.id,
      payload: {
        specversion: '1.0',
        id: record.id,
        source: '/vyapaar/intelligence',
        type: DOMAIN_EVENTS.FORECAST_GENERATED,
        time: new Date().toISOString(),
        datacontenttype: 'application/json',
        data: {
          period,
          expectedForecast: forecast.expectedForecast,
          currency,
          organizationId
        }
      }
    });

    return record;
  },

  async getLatestForecast(organizationId, period = 'weekly', currency = 'INR') {
    let forecast = await RecoveryForecast.findOne({
      where: { organization_id: organizationId, forecast_period: period, currency },
      order: [['generated_at', 'DESC']]
    });

    if (!forecast) {
      forecast = await this.generateForecast(organizationId, { period, currency });
    }

    return forecast;
  },

  async runSimulation(organizationId, scenarioParams = {}) {
    const baseForecast = await this.getLatestForecast(organizationId);
    return simulateCashRecoveryScenario({
      baselineForecast: baseForecast,
      collectionRateAdjustmentPercent: scenarioParams.collection_rate_adjustment_percent || 0,
      delayShiftDays: scenarioParams.delay_shift_days || 0,
      promiseFulfillmentRate: scenarioParams.promise_fulfillment_rate !== undefined ? scenarioParams.promise_fulfillment_rate : 0.85,
      currency: baseForecast.currency || 'INR'
    });
  }
};
