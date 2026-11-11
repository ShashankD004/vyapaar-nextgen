import { z } from 'zod';
import { validate, gstinSchema, panSchema, emailSchema } from '@vyapaar/shared';

const phoneRelaxedRegex = /^[+0-9\s\-()]{7,25}$/;

export const createCustomerSchema = z.object({
  customerName: z
    .string({ required_error: 'Customer name is required' })
    .trim()
    .min(2, 'Customer name must be at least 2 characters')
    .max(255),
  customerType: z.enum(['individual', 'business']).default('business'),
  customerCode: z.string().trim().max(50).optional(),
  displayName: z.string().trim().max(255).optional().nullable(),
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
  website: z.string().trim().url('Invalid website URL').optional().nullable(),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .transform((val) => (val === '' ? null : val))
    .pipe(gstinSchema.nullable())
    .optional(),
  pan: z
    .string()
    .trim()
    .toUpperCase()
    .transform((val) => (val === '' ? null : val))
    .pipe(panSchema.nullable())
    .optional(),
  industry: z.string().trim().max(100).optional().nullable(),
  category: z.string().trim().max(100).optional().nullable(),
  currency: z.string().trim().length(3).toUpperCase().default('INR'),
  creditLimit: z
    .union([z.number(), z.string()])
    .optional()
    .nullable()
    .refine(
      (val) => {
        if (val === undefined || val === null || val === '') return true;
        const num = Number(val);
        return !isNaN(num) && num >= 0;
      },
      { message: 'Credit limit cannot be negative' }
    ),
  paymentTermsDays: z
    .coerce
    .number()
    .int('Payment terms must be an integer')
    .min(0, 'Payment terms cannot be negative')
    .default(0),
  notes: z.string().trim().optional().nullable(),
  contacts: z.array(z.any()).optional(),
  billingAddress: z.any().optional(),
  shippingAddress: z.any().optional()
});

export const updateCustomerSchema = z.object({
  customerName: z.string().trim().min(2).max(255).optional(),
  customerType: z.enum(['individual', 'business']).optional(),
  displayName: z.string().trim().max(255).optional().nullable(),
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
  website: z.string().trim().url('Invalid website URL').optional().nullable(),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .transform((val) => (val === '' ? null : val))
    .pipe(gstinSchema.nullable())
    .optional(),
  pan: z
    .string()
    .trim()
    .toUpperCase()
    .transform((val) => (val === '' ? null : val))
    .pipe(panSchema.nullable())
    .optional(),
  industry: z.string().trim().max(100).optional().nullable(),
  category: z.string().trim().max(100).optional().nullable(),
  currency: z.string().trim().length(3).toUpperCase().optional(),
  creditLimit: z
    .union([z.number(), z.string()])
    .optional()
    .nullable()
    .refine(
      (val) => {
        if (val === undefined || val === null || val === '') return true;
        const num = Number(val);
        return !isNaN(num) && num >= 0;
      },
      { message: 'Credit limit cannot be negative' }
    ),
  paymentTermsDays: z
    .coerce
    .number()
    .int()
    .min(0, 'Payment terms cannot be negative')
    .optional(),
  status: z.enum(['active', 'inactive']).optional(),
  notes: z.string().trim().optional().nullable()
});

export const updateCreditTermsSchema = z.object({
  creditLimit: z
    .union([z.number(), z.string()])
    .optional()
    .nullable()
    .refine(
      (val) => {
        if (val === undefined || val === null || val === '') return true;
        const num = Number(val);
        return !isNaN(num) && num >= 0;
      },
      { message: 'Credit limit cannot be negative' }
    ),
  paymentTermsDays: z
    .coerce
    .number()
    .int('Payment terms must be an integer')
    .min(0, 'Payment terms cannot be negative')
    .optional(),
  currency: z.string().trim().length(3).toUpperCase().optional()
});

export const checkDuplicatesSchema = z.object({
  customerName: z.string().trim().optional(),
  email: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  gstin: z.string().trim().optional(),
  pan: z.string().trim().optional()
});

export const bulkCustomersSchema = z.object({
  customers: z
    .array(createCustomerSchema)
    .min(1, 'Batch must contain at least one customer')
    .max(100, 'Maximum batch size is 100 customers')
});

export function validateCreateCustomer(data) {
  return validate(createCustomerSchema, data);
}

export function validateUpdateCustomer(data) {
  return validate(updateCustomerSchema, data);
}

export function validateCreditTerms(data) {
  return validate(updateCreditTermsSchema, data);
}

export function validateCheckDuplicates(data) {
  return validate(checkDuplicatesSchema, data);
}

export function validateBulkCustomers(data) {
  return validate(bulkCustomersSchema, data);
}
