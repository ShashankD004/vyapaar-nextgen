import { Router } from 'express';
import { statementController } from '../controllers/statement.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';
import { uploadStatementFile } from '../middleware/upload.js';

export const statementRoutes = Router();

statementRoutes.use(authenticate, organizationContext);

statementRoutes.post(
  '/inspect',
  uploadStatementFile,
  requirePermission(['reconciliation.statements.upload', 'reconciliation.read']),
  statementController.inspect
);

statementRoutes.post(
  '/upload',
  uploadStatementFile,
  requirePermission(['reconciliation.statements.upload', 'reconciliation.create']),
  statementController.upload
);

statementRoutes.post(
  '/process',
  uploadStatementFile,
  requirePermission(['reconciliation.statements.process', 'reconciliation.statements.upload', 'reconciliation.create']),
  statementController.upload
);

statementRoutes.post(
  '/',
  uploadStatementFile,
  requirePermission(['reconciliation.statements.upload', 'reconciliation.create']),
  statementController.upload
);

statementRoutes.get(
  '/',
  requirePermission(['reconciliation.statements.upload', 'reconciliation.statements.process', 'reconciliation.read']),
  statementController.list
);

statementRoutes.get(
  '/:id',
  requirePermission(['reconciliation.statements.upload', 'reconciliation.statements.process', 'reconciliation.read']),
  statementController.getById
);

statementRoutes.get(
  '/:id/import-summary',
  requirePermission(['reconciliation.statements.upload', 'reconciliation.statements.process', 'reconciliation.read']),
  statementController.getImportSummary
);

statementRoutes.get(
  '/:id/transactions',
  requirePermission(['reconciliation.statements.upload', 'reconciliation.statements.process', 'reconciliation.read']),
  statementController.getTransactions
);
