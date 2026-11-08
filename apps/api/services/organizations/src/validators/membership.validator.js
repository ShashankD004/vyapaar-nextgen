import { z } from 'zod';
import { validate } from '@vyapaar/shared';

export const updateMemberRoleSchema = z.object({
  role: z.enum(['owner', 'admin', 'member'], {
    errorMap: () => ({ message: "Role must be one of 'owner', 'admin', or 'member'" })
  })
});

export const updateMemberStatusSchema = z.object({
  status: z.enum(['active', 'suspended'], {
    errorMap: () => ({ message: "Status must be one of 'active' or 'suspended'" })
  })
});

export function validateUpdateMemberRole(data) {
  return validate(updateMemberRoleSchema, data);
}

export function validateUpdateMemberStatus(data) {
  return validate(updateMemberStatusSchema, data);
}

