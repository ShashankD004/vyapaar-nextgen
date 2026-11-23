import { ForecastService } from '../services/forecast.service.js';

export const ForecastController = {
  async getForecast(req, res, next) {
    try {
      const { period, currency } = req.query;
      const record = await ForecastService.getLatestForecast(req.organizationId, period, currency);
      res.status(200).json({ success: true, data: record });
    } catch (err) {
      next(err);
    }
  },

  async generateForecast(req, res, next) {
    try {
      const { period, currency } = req.body;
      const record = await ForecastService.generateForecast(req.organizationId, { period, currency });
      res.status(201).json({ success: true, data: record });
    } catch (err) {
      next(err);
    }
  },

  async simulate(req, res, next) {
    try {
      const simulation = await ForecastService.runSimulation(req.organizationId, req.body);
      res.status(200).json({ success: true, data: simulation });
    } catch (err) {
      next(err);
    }
  }
};
