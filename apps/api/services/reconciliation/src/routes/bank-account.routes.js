import { Router } from 'express';
import { bankAccountController } from '../controllers/bank-account.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';

export const bankAccountRoutes = Router();

bankAccountRoutes.use(authenticate, organizationContext);

bankAccountRoutes.post(
  '/',
  requirePermission(['reconciliation.bank_accounts.manage', 'reconciliation.create']),
  bankAccountController.create
);

bankAccountRoutes.get(
  '/',
  requirePermission(['reconciliation.bank_accounts.manage', 'reconciliation.read']),
  bankAccountController.list
);

bankAccountRoutes.get(
  '/:id',
  requirePermission(['reconciliation.bank_accounts.manage', 'reconciliation.read']),
  bankAccountController.getById
);

bankAccountRoutes.put(
  '/:id',
  requirePermission('reconciliation.bank_accounts.manage'),
  bankAccountController.update
);

bankAccountRoutes.patch(
  '/:id/status',
  requirePermission('reconciliation.bank_accounts.manage'),
  bankAccountController.updateStatus
);
