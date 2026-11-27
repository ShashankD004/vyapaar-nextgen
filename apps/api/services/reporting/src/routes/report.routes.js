import { Router } from 'express';
import { reportController } from '../controllers/report.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { requirePermission } from '../middleware/authorization.js';
import { organizationContext } from '../middleware/organizationContext.js';

export const reportRouter = Router();

reportRouter.use(authenticate, organizationContext);

reportRouter.get('/categories', requirePermission('reports.read'), (req, res, next) =>
  reportController.categories(req, res, next)
);
reportRouter.get('/executions', requirePermission('reports.read'), (req, res, next) =>
  reportController.listExecutions(req, res, next)
);
reportRouter.get('/executions/:id', requirePermission('reports.read'), (req, res, next) =>
  reportController.getExecution(req, res, next)
);
reportRouter.post('/executions/:id/cancel', requirePermission('reports.run'), (req, res, next) =>
  reportController.cancelExecution(req, res, next)
);
reportRouter.get('/executions/:id/download', requirePermission('reports.download'), (req, res, next) =>
  reportController.downloadExecution(req, res, next)
);

reportRouter.get('/schedules', requirePermission('reports.read'), (req, res, next) =>
  reportController.listSchedules(req, res, next)
);
reportRouter.post('/schedules', requirePermission('reports.schedule'), (req, res, next) =>
  reportController.createSchedule(req, res, next)
);
reportRouter.patch('/schedules/:id', requirePermission('reports.manage_schedules'), (req, res, next) =>
  reportController.updateSchedule(req, res, next)
);
reportRouter.delete('/schedules/:id', requirePermission('reports.manage_schedules'), (req, res, next) =>
  reportController.deleteSchedule(req, res, next)
);

reportRouter.get('/', requirePermission('reports.read'), (req, res, next) =>
  reportController.catalogue(req, res, next)
);
reportRouter.post('/definitions', requirePermission('reports.manage_definitions'), (req, res, next) =>
  reportController.createDefinition(req, res, next)
);
reportRouter.get('/:reportCode', requirePermission('reports.read'), (req, res, next) =>
  reportController.getDefinition(req, res, next)
);
reportRouter.post('/:reportCode/run', requirePermission('reports.run'), (req, res, next) =>
  reportController.run(req, res, next)
);
