import { Router } from 'express';
import platformAdminRoutes from './platform-admin.routes.js';
import { platformAdminOpenApiSpec } from '../utils/openapi-spec.js';

const router = Router();
router.get('/docs/openapi.json', (_req, res) => {
  res.json(platformAdminOpenApiSpec);
});
router.use('/', platformAdminRoutes);
export default router;
