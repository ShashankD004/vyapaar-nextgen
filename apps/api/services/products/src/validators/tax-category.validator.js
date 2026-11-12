import { z } from 'zod';

export const createTaxCategorySchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Tax code is required')
    .max(40)
    .regex(/^[A-Za-z0-9_-]+$/, 'Tax code must be alphanumeric/underscore/hyphen')
    .transform((v) => v.toUpperCase()),
  name: z.string().trim().min(1, 'Tax category name is required').max(120),
  taxRate: z.coerce.number().min(0).max(100),
  taxType: z.enum(['gst', 'exempt', 'zero_rated', 'custom']).default('custom'),
  description: z.string().trim().max(500).optional().nullable()
});
