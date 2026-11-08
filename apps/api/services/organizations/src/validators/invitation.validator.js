import { z } from 'zod';
import { validate } from '@vyapaar/shared';

export const createInvitationSchema = z.object({
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  role: z.enum(['owner', 'admin', 'member']).default('member')
});

export const acceptInvitationSchema = z.object({
  token: z.string().trim().min(1, 'Invitation token is required')
});

export function validateCreateInvitation(data) {
  return validate(createInvitationSchema, data);
}

export function validateAcceptInvitation(data) {
  return validate(acceptInvitationSchema, data);
}

