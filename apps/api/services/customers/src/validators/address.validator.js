import { z } from 'zod';
import { validate } from '@vyapaar/shared';

export const createAddressSchema = z.object({
  addressType: z.enum(['billing', 'shipping', 'office', 'other']).default('billing'),
  addressLine1: z
    .string({ required_error: 'Address line 1 is required' })
    .trim()
    .min(3, 'Address line 1 must be at least 3 characters')
    .max(255),
  addressLine2: z.string().trim().max(255).optional().nullable(),
  city: z
    .string({ required_error: 'City is required' })
    .trim()
    .min(2, 'City must be at least 2 characters')
    .max(100),
  state: z.string().trim().max(100).optional().nullable(),
  postalCode: z.string().trim().max(20).optional().nullable(),
  country: z.string().trim().max(100).default('IN'),
  isDefault: z.boolean().default(false)
});

export const updateAddressSchema = z.object({
  addressType: z.enum(['billing', 'shipping', 'office', 'other']).optional(),
  addressLine1: z.string().trim().min(3).max(255).optional(),
  addressLine2: z.string().trim().max(255).optional().nullable(),
  city: z.string().trim().min(2).max(100).optional(),
  state: z.string().trim().max(100).optional().nullable(),
  postalCode: z.string().trim().max(20).optional().nullable(),
  country: z.string().trim().max(100).optional(),
  isDefault: z.boolean().optional()
});

export function validateCreateAddress(data) {
  return validate(createAddressSchema, data);
}

export function validateUpdateAddress(data) {
  return validate(updateAddressSchema, data);
}
