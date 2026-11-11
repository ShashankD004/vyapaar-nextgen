import { z } from 'zod';
import { validate } from '@vyapaar/shared';

export const assignRoleSchema = z.object({
  userId: z.string().uuid({ message: 'Target userId must be a valid UUID' }),
  roleId: z.string().uuid({ message: 'Target roleId must be a valid UUID' })
});

export function validateAssignRole(data) {
  return validate(assignRoleSchema, data);
}
