import { Router } from 'express';
import { TaskController } from '../controllers/task.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { organizationContext } from '../middleware/organizationContext.js';
import { requirePermission } from '../middleware/authorization.js';
import { validate, createTaskSchema } from '../validators/collections.validator.js';

export const taskRoutes = Router();

taskRoutes.use(authenticate, organizationContext);

taskRoutes.get('/', requirePermission('collections.read'), TaskController.listTasks);
taskRoutes.post('/', requirePermission('collections.tasks.create'), validate(createTaskSchema), TaskController.createTask);
taskRoutes.get('/:id', requirePermission('collections.read'), TaskController.getTaskById);
taskRoutes.patch('/:id', requirePermission('collections.tasks.update'), TaskController.updateTask);
taskRoutes.post('/:id/complete', requirePermission('collections.tasks.update'), TaskController.completeTask);
taskRoutes.post('/:id/cancel', requirePermission('collections.tasks.update'), TaskController.cancelTask);
