import { Router } from 'express';
import messageRoutes from './message.routes.js';
import templateRoutes from './template.routes.js';
import preferenceRoutes from './preference.routes.js';
import webhookRoutes from './webhook.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import { getOpenApiSpec } from '../utils/openapi-spec.js';

const router = Router();

router.get('/docs/openapi.json', (_req, res) => {
  return res.status(200).json(getOpenApiSpec());
});

// Webhooks mounted first (signature-based authentication, no JWT required)
router.use(webhookRoutes);

router.use(dashboardRoutes);
router.use(messageRoutes);
router.use(templateRoutes);
router.use(preferenceRoutes);

export default router;
