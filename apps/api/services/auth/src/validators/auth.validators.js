import { z } from 'zod';
import { ValidationError } from '@vyapaar/shared';
import { SECURITY_CONFIG } from '../config/security.js';

export const registerSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(100),
  lastName: z.string().trim().min(1, 'Last name is required').max(100),
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  password: z
    .string()
    .min(SECURITY_CONFIG.PASSWORD_RULES.MIN_LENGTH, `Password must be at least ${SECURITY_CONFIG.PASSWORD_RULES.MIN_LENGTH} characters`)
    .max(SECURITY_CONFIG.PASSWORD_RULES.MAX_LENGTH)
    .regex(SECURITY_CONFIG.PASSWORD_RULES.REGEX, SECURITY_CONFIG.PASSWORD_RULES.DESCRIPTION)
});

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(1, 'Verification token is required')
});

export const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required')
});

export const googleLoginSchema = z.object({
  idToken: z.string().trim().min(10, 'Google ID token is required')
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().trim().min(1, 'Refresh token is required')
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Invalid email address').toLowerCase()
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(1, 'Reset token is required'),
  newPassword: z
    .string()
    .min(SECURITY_CONFIG.PASSWORD_RULES.MIN_LENGTH, `Password must be at least ${SECURITY_CONFIG.PASSWORD_RULES.MIN_LENGTH} characters`)
    .max(SECURITY_CONFIG.PASSWORD_RULES.MAX_LENGTH)
    .regex(SECURITY_CONFIG.PASSWORD_RULES.REGEX, SECURITY_CONFIG.PASSWORD_RULES.DESCRIPTION)
});

/**
 * Middleware factory that validates req.body against a Zod schema.
 * Throws a standard ValidationError from @vyapaar/shared on failure.
 * @param {z.ZodSchema} schema
 */
export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.errors.map((err) => ({
        field: err.path.join('.'),
        message: err.message
      }));
      return next(new ValidationError('Validation failed', details));
    }
    req.body = result.data;
    next();
  };
}

