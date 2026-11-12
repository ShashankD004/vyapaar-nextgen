import { z } from 'zod';
import { validate, emailSchema } from '@vyapaar/shared';

const phoneRelaxedRegex = /^[+0-9\s\-()]{7,25}$/;

function normalizeContactKeys(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw;
  const out = { ...raw };
  delete out.organizationId;
  delete out.organization_id;
  if (out.contactName === undefined && out.contact_name !== undefined) {
    out.contactName = out.contact_name;
  }
  if (out.alternatePhone === undefined && out.alternate_phone !== undefined) {
    out.alternatePhone = out.alternate_phone;
  }
  if (out.isPrimary === undefined && out.is_primary !== undefined) {
    out.isPrimary = out.is_primary;
  }
  return out;
}

const optionalPhone = z
  .string()
  .trim()
  .transform((val) => (val === '' ? null : val))
  .refine((val) => val === null || phoneRelaxedRegex.test(val), {
    message: 'Invalid phone number format'
  })
  .optional()
  .nullable();

export const createContactSchema = z.preprocess(
  normalizeContactKeys,
  z.object({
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
    phone: optionalPhone,
    alternatePhone: optionalPhone,
    isPrimary: z.boolean().default(false),
    department: z.string().trim().max(100).optional().nullable(),
    status: z.enum(['active', 'inactive']).default('active')
  })
);

export const updateContactSchema = z.preprocess(
  normalizeContactKeys,
  z.object({
    contactName: z.string().trim().min(2).max(255).optional(),
    designation: z.string().trim().max(100).optional().nullable(),
    email: z
      .string()
      .trim()
      .transform((val) => (val === '' ? null : val))
      .pipe(emailSchema.nullable())
      .optional(),
    phone: optionalPhone,
    alternatePhone: optionalPhone,
    isPrimary: z.boolean().optional(),
    department: z.string().trim().max(100).optional().nullable(),
    status: z.enum(['active', 'inactive']).optional()
  })
);

export function validateCreateContact(data) {
  return validate(createContactSchema, data);
}

export function validateUpdateContact(data) {
  return validate(updateContactSchema, data);
}
