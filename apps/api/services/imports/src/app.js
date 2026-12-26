import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import { AppError, createRequirePermission } from '@vyapaar/shared';
import { env } from './config/env.js';
import { ImportJob, ImportRow } from './models/index.js';
import { createAndPreviewImport, executeImportJob } from './services/import.service.js';

function authenticate(req, _res, next) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) return next(new AppError('Unauthorized', 401, 'UNAUTHORIZED'));
  try {
    const decoded = jwt.verify(auth.slice(7), env.jwtAccessSecret, { issuer: env.jwtIssuer, audience: env.jwtAudience });
    req.user = { id: decoded.sub || decoded.id, roles: decoded.roles || [], permissions: decoded.permissions || [] };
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
  app.use(express.json({ limit: '10mb' }));

  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'imports' }));
  app.get('/ready', (_req, res) => res.json({ status: 'ready', service: 'imports' }));

  app.use('/api/v1/imports', authenticate, orgContext);

  app.get('/api/v1/imports', createRequirePermission('imports.read'), async (req, res, next) => {
    try {
      const jobs = await ImportJob.findAll({ where: { organizationId: req.organizationId }, order: [['createdAt', 'DESC']] });
      res.json({ success: true, data: jobs });
    } catch (e) { next(e); }
  });

  app.post('/api/v1/imports/preview', createRequirePermission('imports.create'), async (req, res, next) => {
    try {
      const job = await createAndPreviewImport({ organizationId: req.organizationId, userId: req.user.id, ...req.body });
      res.status(201).json({ success: true, data: job });
    } catch (e) { next(e); }
  });

  app.post('/api/v1/imports/:id/execute', createRequirePermission('imports.create'), async (req, res, next) => {
    try {
      const job = await executeImportJob({ organizationId: req.organizationId, jobId: req.params.id, retryFailedOnly: false });
      res.json({ success: true, data: job });
    } catch (e) { next(e); }
  });

  app.post('/api/v1/imports/:id/retry', createRequirePermission('imports.create'), async (req, res, next) => {
    try {
      const job = await executeImportJob({ organizationId: req.organizationId, jobId: req.params.id, retryFailedOnly: true });
      res.json({ success: true, data: job });
    } catch (e) { next(e); }
  });

  app.get('/api/v1/imports/:id/errors', createRequirePermission('imports.read'), async (req, res, next) => {
    try {
      const rows = await ImportRow.findAll({ where: { jobId: req.params.id, organizationId: req.organizationId, status: ['INVALID', 'FAILED', 'SKIPPED_DUPLICATE'] } });
      const csv = ['rowNumber,status,errorMessage', ...rows.map((r) => `${r.rowNumber},${r.status},"${String(r.errorMessage || '').replace(/"/g, '""')}"`)].join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.status(200).send(csv);
    } catch (e) { next(e); }
  });

  app.use((err, _req, res, _next) => {
    const status = err.statusCode || 500;
    res.status(status).json({ success: false, error: { code: err.errorCode || 'ERROR', message: err.message } });
  });
  return app;
}
