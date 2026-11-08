import { Router } from 'express';
import organizationRoutes from './organization.routes.js';
import { invitationController } from '../controllers/invitation.controller.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

router.use('/organizations', organizationRoutes);
router.post('/invitations/accept', authenticate, invitationController.accept);

export default router;

