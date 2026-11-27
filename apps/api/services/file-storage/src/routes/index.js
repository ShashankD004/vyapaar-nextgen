import { Router } from 'express';
import fileRoutes from './file.routes.js';
import { fileStorageOpenApiSpec } from '../utils/openapi-spec.js';

const router = Router();
router.get('/docs/openapi.json', (_req, res) => {
  res.json(fileStorageOpenApiSpec);
});
router.use('/', fileRoutes);
export default router;
