import { Router } from 'express';
import { PromiseController } from '../controllers/promise.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';
import { validate, createPromiseSchema } from '../validators/collections.validator.js';

export const promiseRoutes = Router();

promiseRoutes.use(authenticate, organizationContext);

promiseRoutes.get('/', requirePermission('collections.read'), PromiseController.listPromises);
promiseRoutes.post('/', requirePermission('collections.promises.create'), validate(createPromiseSchema), PromiseController.createPromise);
promiseRoutes.post('/evaluate-past-due', requirePermission('collections.promises.manage'), PromiseController.evaluatePastDue);
promiseRoutes.get('/:id', requirePermission('collections.read'), PromiseController.getPromiseById);
promiseRoutes.post('/:id/cancel', requirePermission('collections.promises.manage'), PromiseController.cancelPromise);
