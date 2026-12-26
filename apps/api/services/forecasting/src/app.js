import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import { AppError, createRequirePermission } from '@vyapaar/shared';
import { CashflowForecastRun } from './models/index.js';

const JWT_SECRET = process.env.JWT_ACCESS_SECRET || 'your_jwt_secret_key_minimum_32_characters_here';
const JWT_ISSUER = process.env.JWT_ISSUER || 'vyapaar.auth';
const JWT_AUDIENCE = process.env.JWT_AUDIENCE || 'vyapaar.client';

function toPaise(val) {
  const str = String(val ?? '0').trim();
  const [i, f = ''] = str.split('.');
  return BigInt(`${i}${(f + '00').slice(0, 2)}`);
}
function fromPaise(p) {
  const abs = p < 0n ? -p : p;
  return `${p < 0n ? '-' : ''}${abs / 100n}.${String(abs % 100n).padStart(2, '0')}`;
}

export function computeForecastScenarios({ invoices = [], promises = [], scenarioRateOverrides = {} }) {
  const byCurrency = {};
  for (const inv of invoices) {
    const curr = inv.currency || 'INR';
    if (!byCurrency[curr]) byCurrency[curr] = { open: 0n, promised: 0n };
    byCurrency[curr].open += toPaise(inv.outstandingAmount ?? inv.totalAmount);
  }
  for (const p of promises) {
    const curr = p.currency || 'INR';
    if (!byCurrency[curr]) byCurrency[curr] = { open: 0n, promised: 0n };
    // Promises are tracked separately with uncertainty — never counted as confirmed cash
    byCurrency[curr].promised += toPaise(p.amount);
  }

  const baseRate = BigInt(scenarioRateOverrides.base ?? 75);
  const consRate = BigInt(scenarioRateOverrides.conservative ?? 50);
  const bestRate = BigInt(scenarioRateOverrides.best_case ?? 95);

  const scenarios = {};
  for (const [curr, totals] of Object.entries(byCurrency)) {
    scenarios[curr] = {
      openReceivables: fromPaise(totals.open),
      promisedPaymentsUnconfirmed: fromPaise(totals.promised),
      baseCaseInflow: fromPaise((totals.open * baseRate) / 100n),
      conservativeInflow: fromPaise((totals.open * consRate) / 100n),
      bestCaseInflow: fromPaise((totals.open * bestRate) / 100n),
      confidenceLevel: invoices.length >= 5 ? 'MEDIUM' : 'LOW'
    };
  }
  return scenarios;
}

function authenticate(req, _res, next) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) return next(new AppError('Unauthorized', 401, 'UNAUTHORIZED'));
  try {
    req.user = jwt.verify(auth.slice(7), JWT_SECRET, { issuer: JWT_ISSUER, audience: JWT_AUDIENCE });
    return next();
  } catch {
    return next(new AppError('Invalid token', 401, 'INVALID_TOKEN'));
  }
}

function orgContext(req, _res, next) {
  const orgId = req.headers['x-organization-id'];
  if (!orgId) return next(new AppError('x-organization-id required', 400, 'MISSING_ORGANIZATION_ID'));
  req.organizationId = String(orgId);
  return next();
}

export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'forecasting' }));
  app.get('/ready', (_req, res) => res.json({ status: 'ready', service: 'forecasting' }));

  app.use('/api/v1/forecasting', authenticate, orgContext);

  app.post('/api/v1/forecasting/simulate', createRequirePermission('forecasting.create'), async (req, res, next) => {
    try {
      const scenarios = computeForecastScenarios(req.body || {});
      res.json({ success: true, data: { organizationId: req.organizationId, isolatedSimulation: true, scenarios } });
    } catch (e) { next(e); }
  });

  app.get('/api/v1/forecasting/history', createRequirePermission('forecasting.read'), async (req, res, next) => {
    try {
      const rows = await CashflowForecastRun.findAll({ where: { organizationId: req.organizationId } });
      res.json({ success: true, data: rows });
    } catch (e) { next(e); }
  });

  app.use((err, _req, res, _next) => {
    res.status(err.statusCode || 500).json({ success: false, error: { code: err.errorCode || 'ERROR', message: err.message } });
  });
  return app;
}
