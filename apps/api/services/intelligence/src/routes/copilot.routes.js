import { Router } from 'express';
import { CopilotController } from '../controllers/copilot.controller.js';
import { requirePermission } from '../middleware/authorization.js';
import { validateBody, copilotInquirySchema } from '../validators/intelligence.validator.js';

export const copilotRoutes = Router();

copilotRoutes.post('/inquire', requirePermission('intelligence.copilot'), validateBody(copilotInquirySchema), CopilotController.inquire);
copilotRoutes.get('/conversations/:conversationId/messages', requirePermission('intelligence.copilot'), CopilotController.listMessages);
