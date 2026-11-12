import { z } from 'zod';
import { validate } from '@vyapaar/shared';

function normalizeAddressKeys(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw;
  const out = { ...raw };
  delete out.organizationId;
  delete out.organization_id;
  if (out.addressType === undefined && out.address_type !== undefined) {
    out.addressType = out.address_type;
  }
  if (out.addressLine1 === undefined) {
    out.addressLine1 = out.address_line_1 ?? out.address_line1;
  }
  if (out.addressLine2 === undefined) {
    out.addressLine2 = out.address_line_2 ?? out.address_line2;
  }
  if (out.postalCode === undefined && out.postal_code !== undefined) {
    out.postalCode = out.postal_code;
  }
  if (out.isDefault === undefined && out.is_default !== undefined) {
    out.isDefault = out.is_default;
  }
  return out;
}

export const createAddressSchema = z.preprocess(
  normalizeAddressKeys,
  z.object({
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
  })
);

export const updateAddressSchema = z.preprocess(
  normalizeAddressKeys,
  z.object({
    addressType: z.enum(['billing', 'shipping', 'office', 'other']).optional(),
    addressLine1: z.string().trim().min(3).max(255).optional(),
    addressLine2: z.string().trim().max(255).optional().nullable(),
    city: z.string().trim().min(2).max(100).optional(),
    state: z.string().trim().max(100).optional().nullable(),
    postalCode: z.string().trim().max(20).optional().nullable(),
    country: z.string().trim().max(100).optional(),
    isDefault: z.boolean().optional()
  })
);

export function validateCreateAddress(data) {
  return validate(createAddressSchema, data);
}

export function validateUpdateAddress(data) {
  return validate(updateAddressSchema, data);
}
