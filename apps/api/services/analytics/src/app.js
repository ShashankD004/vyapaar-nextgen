import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import { AppError, createRequirePermission } from '@vyapaar/shared';
import { AnalyticsMetricSnapshot, sequelize } from './models/index.js';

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
    const invStatus = String(inv.status || '').toLowerCase();
    if (invStatus === 'draft' || invStatus === 'voided') continue;
    const curr = inv.currency || 'INR';
    if (!byCurrency[curr]) byCurrency[curr] = { billed: 0n, collected: 0n, invoiceCount: 0 };
    byCurrency[curr].billed += toPaise(inv.totalAmount);
    byCurrency[curr].invoiceCount += 1;
  }
  for (const pay of payments) {
    // Only confirmed/allocated/settled allocations count as collected; promises & unmatched bank lines are excluded
    const st = String(pay.status || '').toUpperCase();
    if (st !== 'CONFIRMED' && st !== 'ALLOCATED' && st !== 'SETTLED') continue;
    const curr = pay.currency || 'INR';
    if (!byCurrency[curr]) byCurrency[curr] = { billed: 0n, collected: 0n, invoiceCount: 0 };
    byCurrency[curr].collected += toPaise(pay.amount);
  }
  const result = {};
  for (const [curr, totals] of Object.entries(byCurrency)) {
    const outstanding = totals.billed > totals.collected ? totals.billed - totals.collected : 0n;
    result[curr] = {
      billedAmount: fromPaise(totals.billed),
      collectedAmount: fromPaise(totals.collected),
      outstandingAmount: fromPaise(outstanding),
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

  app.use('/api/v1/analytics', authenticate, orgContext, createRequirePermission('analytics.read'));

  app.get('/api/v1/analytics/kpis', async (req, res, next) => {
    try {
      let sourceData;
      if (customSourceFetcher) {
        sourceData = await customSourceFetcher(req.organizationId);
      } else if (process.env.NODE_ENV === 'test') {
        sourceData = { invoices: [], payments: [] };
      } else {
        const [invoices] = await sequelize.query(
          `SELECT currency, grand_total AS totalAmount, balance_due AS outstandingAmount, status
           FROM invoices
           WHERE organization_id = :orgId AND status NOT IN ('draft', 'voided')`,
          { replacements: { orgId: req.organizationId } }
        );
        const [payments] = await sequelize.query(
          `SELECT pa.currency, pa.allocated_amount AS amount, 'ALLOCATED' AS status
           FROM payment_allocations pa
           INNER JOIN invoices i ON i.id = pa.invoice_id AND i.organization_id = pa.organization_id
           WHERE pa.organization_id = :orgId
             AND pa.allocation_status = 'active'
             AND i.status NOT IN ('draft', 'voided')`,
          { replacements: { orgId: req.organizationId } }
        );
        sourceData = { invoices, payments };
      }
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
