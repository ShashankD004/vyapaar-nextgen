import { Router } from 'express';
import subscriptionRoutes from './subscription.routes.js';
import { subscriptionsOpenApiSpec } from '../utils/openapi-spec.js';

const router = Router();
router.get('/docs/openapi.json', (_req, res) => {
  res.json(subscriptionsOpenApiSpec);
});
router.use('/', subscriptionRoutes);
export default router;
