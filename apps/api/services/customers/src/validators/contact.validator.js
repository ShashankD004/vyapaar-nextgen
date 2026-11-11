import { z } from 'zod';
import { validate, emailSchema } from '@vyapaar/shared';

const phoneRelaxedRegex = /^[+0-9\s\-()]{7,25}$/;

export const createContactSchema = z.object({
  contactName: z
    .string({ required_error: 'Contact name is required' })
    .trim()
    .min(2, 'Contact name must be at least 2 characters')
    .max(255),
  designation: z.string().trim().max(100).optional().nullable(),
  email: z
    .string()
    .trim()
    .transform((val) => (val === '' ? null : val))
    .pipe(emailSchema.nullable())
    .optional(),
  phone: z
    .string()
    .trim()
    .regex(phoneRelaxedRegex, 'Invalid phone number format')
    .optional()
    .nullable(),
  alternatePhone: z
    .string()
    .trim()
    .regex(phoneRelaxedRegex, 'Invalid phone number format')
    .optional()
    .nullable(),
  isPrimary: z.boolean().default(false),
  department: z.string().trim().max(100).optional().nullable(),
  status: z.enum(['active', 'inactive']).default('active')
});

export const updateContactSchema = z.object({
  contactName: z.string().trim().min(2).max(255).optional(),
  designation: z.string().trim().max(100).optional().nullable(),
  email: z
    .string()
    .trim()
    .transform((val) => (val === '' ? null : val))
    .pipe(emailSchema.nullable())
    .optional(),
  phone: z
    .string()
    .trim()
    .regex(phoneRelaxedRegex, 'Invalid phone number format')
    .optional()
    .nullable(),
  alternatePhone: z
    .string()
    .trim()
    .regex(phoneRelaxedRegex, 'Invalid phone number format')
    .optional()
    .nullable(),
  isPrimary: z.boolean().optional(),
  department: z.string().trim().max(100).optional().nullable(),
  status: z.enum(['active', 'inactive']).optional()
});

export function validateCreateContact(data) {
  return validate(createContactSchema, data);
}

export function validateUpdateContact(data) {
  return validate(updateContactSchema, data);
}
