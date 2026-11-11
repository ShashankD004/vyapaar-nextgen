import { z } from 'zod';
import { validate } from '@vyapaar/shared';
import { VALID_PERMISSION_KEYS } from '../constants/permissions.js';

export const createRoleSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100).optional(),
    displayName: z
      .string()
      .trim()
      .min(2, 'Display name must be at least 2 characters')
      .max(100)
      .optional(),
    description: z.string().trim().max(255).optional(),
    permissions: z
      .array(z.string().trim())
      .min(1, 'Role must contain at least one permission')
      .refine(
        (keys) => keys.every((k) => VALID_PERMISSION_KEYS.has(k)),
        {
          message: 'One or more permissions are not valid entries in the permission catalogue'
        }
      )
  })
  .refine((data) => data.name || data.displayName, {
    message: 'Role name or displayName is required',
    path: ['displayName']
  });

export const updateRoleSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  displayName: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(255).optional()
});

export const replacePermissionsSchema = z.object({
  permissions: z
    .array(z.string().trim())
    .min(1, 'At least one permission is required')
    .refine(
      (keys) => keys.every((k) => VALID_PERMISSION_KEYS.has(k)),
      {
        message: 'One or more permissions are not valid entries in the permission catalogue'
      }
    )
});

export function validateCreateRole(data) {
  const validated = validate(createRoleSchema, data);
  return {
    ...validated,
    displayName: validated.displayName || validated.name
  };
}

export function validateUpdateRole(data) {
  const validated = validate(updateRoleSchema, data);
  return {
    ...validated,
    displayName: validated.displayName || validated.name
  };
}

export function validateReplacePermissions(data) {
  return validate(replacePermissionsSchema, data);
}
