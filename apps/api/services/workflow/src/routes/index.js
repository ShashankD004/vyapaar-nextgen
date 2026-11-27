import { Router } from 'express';
import workflowRoutes from './workflow.routes.js';
import { workflowOpenApiSpec } from '../utils/openapi-spec.js';

const router = Router();

router.get('/docs/openapi.json', (_req, res) => {
  res.json(workflowOpenApiSpec);
});

router.use('/', workflowRoutes);

export default router;
