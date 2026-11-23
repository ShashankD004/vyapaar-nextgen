import { Router } from 'express';
import { WebhookController } from '../controllers/webhook.controller.js';

const router = Router();

// Webhooks are verified using cryptographic signatures (not bearer JWTs)
router.post('/webhooks/:provider', WebhookController.handleWebhook);

export default router;
