import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';
import { AuditController } from '../controllers/audit.controller.js';
import { IntegrityController } from '../controllers/integrity.controller.js';
import { DashboardController } from '../controllers/dashboard.controller.js';
import { ExportController } from '../controllers/export.controller.js';

export const auditRouter = Router();

// Apply auth and tenant context across all audit APIs
auditRouter.use(authenticate, organizationContext);

// Dashboard summary
auditRouter.get('/dashboard', requirePermission('audit.read'), DashboardController.getSummary);
auditRouter.get('/summary', requirePermission('audit.read'), DashboardController.getSummary);

// Cryptographic hash-chain integrity verification
auditRouter.post('/integrity/verify', requirePermission('audit.verify'), IntegrityController.verify);
auditRouter.get('/integrity/checkpoints', requirePermission('audit.verify'), IntegrityController.listCheckpoints);

// Export
auditRouter.post('/export', requirePermission('audit.export'), ExportController.export);

// Audit events query & detail
auditRouter.get('/events', requirePermission('audit.read'), AuditController.queryEvents);
auditRouter.post('/events', requirePermission('audit.read'), AuditController.recordEvent);
auditRouter.get('/events/:id', requirePermission('audit.read'), AuditController.getEventById);
