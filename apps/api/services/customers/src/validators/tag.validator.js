import { z } from 'zod';
import { validate, uuidSchema } from '@vyapaar/shared';

export const createTagSchema = z.object({
  tagName: z
    .string({ required_error: 'Tag name is required' })
    .trim()
    .min(2, 'Tag name must be at least 2 characters')
    .max(100),
  description: z.string().trim().max(255).optional().nullable()
});

export const updateTagSchema = z.object({
  tagName: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(255).optional().nullable()
});

export const assignTagSchema = z.object({
  tagId: uuidSchema
});

export function validateCreateTag(data) {
  return validate(createTagSchema, data);
}

export function validateUpdateTag(data) {
  return validate(updateTagSchema, data);
}

export function validateAssignTag(data) {
  return validate(assignTagSchema, data);
}
