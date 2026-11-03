import { Router } from 'express';
import { authController } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import {
  registerSchema,
  verifyEmailSchema,
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  validateBody
} from '../validators/auth.validators.js';
import { strictAuthRateLimiter } from '../middleware/rateLimiter.js';

export const authRouter = Router();

// Public Authentication Endpoints
authRouter.post('/register', validateBody(registerSchema), authController.register);
authRouter.post('/verify-email', validateBody(verifyEmailSchema), authController.verifyEmail);
authRouter.post('/login', strictAuthRateLimiter, validateBody(loginSchema), authController.login);
authRouter.post('/refresh', validateBody(refreshTokenSchema), authController.refresh);
authRouter.post('/logout', authController.logout);
authRouter.post('/forgot-password', strictAuthRateLimiter, validateBody(forgotPasswordSchema), authController.forgotPassword);
authRouter.post('/reset-password', strictAuthRateLimiter, validateBody(resetPasswordSchema), authController.resetPassword);

// Protected Authentication Endpoints
authRouter.get('/me', authenticate, authController.getMe);
authRouter.post('/logout-all', authenticate, authController.logoutAll);

