import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import { AppError } from '@vyapaar/shared';
import { AnalyticsMetricSnapshot } from './models/index.js';

const JWT_SECRET = process.env.JWT_ACCESS_SECRET || 'your_jwt_secret_key_minimum_32_characters_here';
const JWT_ISSUER = process.env.JWT_ISSUER || 'vyapaar.auth';
const JWT_AUDIENCE = process.env.JWT_AUDIENCE || 'vyapaar.client';

let customSourceFetcher = null;
export function setAnalyticsSourceFetcherForTest(fn) {
  customSourceFetcher = fn;
}

function toPaise(val) {
  const str = String(val ?? '0').trim();
  const [i, f = ''] = str.split('.');
  return BigInt(`${i}${(f + '00').slice(0, 2)}`);
}
function fromPaise(p) {
  const abs = p < 0n ? -p : p;
  return `${p < 0n ? '-' : ''}${abs / 100n}.${String(abs % 100n).padStart(2, '0')}`;
}

export function computeCurrencyIsolatedKPIs({ invoices = [], payments = [] }) {
  const byCurrency = {};
  for (const inv of invoices) {
    const curr = inv.currency || 'INR';
    if (!byCurrency[curr]) byCurrency[curr] = { billed: 0n, collected: 0n, outstanding: 0n, invoiceCount: 0 };
    byCurrency[curr].billed += toPaise(inv.totalAmount);
    byCurrency[curr].outstanding += toPaise(inv.outstandingAmount ?? inv.totalAmount);
    byCurrency[curr].invoiceCount += 1;
  }
  for (const pay of payments) {
    // Only confirmed payments count as collected; promises & unmatched bank lines are excluded
    if (pay.status !== 'CONFIRMED' && pay.status !== 'ALLOCATED' && pay.status !== 'SETTLED') continue;
    const curr = pay.currency || 'INR';
    if (!byCurrency[curr]) byCurrency[curr] = { billed: 0n, collected: 0n, outstanding: 0n, invoiceCount: 0 };
    byCurrency[curr].collected += toPaise(pay.amount);
  }
  const result = {};
  for (const [curr, totals] of Object.entries(byCurrency)) {
    result[curr] = {
      billedAmount: fromPaise(totals.billed),
      collectedAmount: fromPaise(totals.collected),
      outstandingAmount: fromPaise(totals.outstanding),
      invoiceCount: totals.invoiceCount
    };
  }
  return result;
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

  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'analytics' }));
  app.get('/ready', (_req, res) => res.json({ status: 'ready', service: 'analytics' }));

  app.use('/api/v1/analytics', authenticate, orgContext);

  app.get('/api/v1/analytics/kpis', async (req, res, next) => {
    try {
      const sourceData = customSourceFetcher ? await customSourceFetcher(req.organizationId) : { invoices: [], payments: [] };
      const currencyKPIs = computeCurrencyIsolatedKPIs(sourceData);
      res.json({ success: true, data: { organizationId: req.organizationId, currencyKPIs } });
    } catch (e) { next(e); }
  });

  app.get('/api/v1/analytics/snapshots', async (req, res, next) => {
    try {
      const rows = await AnalyticsMetricSnapshot.findAll({ where: { organizationId: req.organizationId } });
      res.json({ success: true, data: rows });
    } catch (e) { next(e); }
  });

  app.use((err, _req, res, _next) => {
    res.status(err.statusCode || 500).json({ success: false, error: { code: err.errorCode || 'ERROR', message: err.message } });
  });
  return app;
}
