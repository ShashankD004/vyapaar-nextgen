import { z } from 'zod';
import { uuidSchema } from '@vyapaar/shared';

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(150),
  description: z.string().trim().max(1000).optional().nullable(),
  parentId: uuidSchema.optional().nullable().or(z.literal('').transform(() => null))
});

export const updateCategorySchema = z
  .object({
    name: z.string().trim().min(1).max(150).optional(),
    description: z.string().trim().max(1000).optional().nullable(),
    parentId: uuidSchema.optional().nullable().or(z.literal('').transform(() => null)),
    status: z.enum(['active', 'archived']).optional()
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for category update'
  });
