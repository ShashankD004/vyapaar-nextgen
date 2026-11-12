import { z } from 'zod';

export const createUnitSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Unit code is required')
    .max(20)
    .regex(/^[A-Za-z0-9_-]+$/, 'Unit code must be alphanumeric')
    .transform((v) => v.toUpperCase()),
  name: z.string().trim().min(1, 'Unit name is required').max(100),
  description: z.string().trim().max(500).optional().nullable()
});
