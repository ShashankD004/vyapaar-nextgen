import { z } from 'zod';
import { validate, gstinSchema, panSchema, emailSchema } from '@vyapaar/shared';

const phoneRelaxedRegex = /^[+0-9\s\-()]{7,25}$/;

function normalizeCustomerKeys(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw;
  const out = { ...raw };
  // Never accept tenant/entity ID overrides from request body
  delete out.organizationId;
  delete out.organization_id;
  delete out.id;

  const aliases = [
    ['customer_name', 'customerName'],
    ['customer_type', 'customerType'],
    ['customer_code', 'customerCode'],
    ['display_name', 'displayName'],
    ['alternate_phone', 'alternatePhone'],
    ['credit_limit', 'creditLimit'],
    ['payment_terms_days', 'paymentTermsDays'],
    ['credit_status', 'creditStatus'],
    ['credit_notes', 'creditNotes'],
    ['billing_address', 'billingAddress'],
    ['shipping_address', 'shippingAddress'],
    ['address_line_1', 'addressLine1'],
    ['address_line_2', 'addressLine2'],
    ['postal_code', 'postalCode'],
    ['date_of_birth', 'dateOfBirth']
  ];
  for (const [snake, camel] of aliases) {
    if (out[camel] === undefined && out[snake] !== undefined) {
      out[camel] = out[snake];
    }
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

const optionalUrl = z
  .string()
  .trim()
  .transform((val) => (val === '' ? null : val))
  .refine(
    (val) => {
      if (val === null) return true;
      try {
        new URL(val);
        return true;
      } catch {
        return false;
      }
    },
    { message: 'Invalid website URL' }
  )
  .optional()
  .nullable();

const creditLimitField = z
  .union([z.number(), z.string()])
  .optional()
  .nullable()
  .refine(
    (val) => {
      if (val === undefined || val === null || val === '') return true;
      const num = Number(val);
      return !Number.isNaN(num) && Number.isFinite(num) && num >= 0;
    },
    { message: 'Credit limit cannot be negative' }
  );

export const createCustomerSchema = z.preprocess(
  normalizeCustomerKeys,
  z.object({
    customerName: z
      .string({ required_error: 'Customer name is required' })
      .trim()
      .min(2, 'Customer name must be at least 2 characters')
      .max(255),
    customerType: z.enum(['individual', 'business']).default('individual'),
    customerCode: z.string().trim().max(50).optional(),
    displayName: z.string().trim().max(255).optional().nullable(),
    email: z
      .string()
      .trim()
      .transform((val) => (val === '' ? null : val))
      .pipe(emailSchema.nullable())
      .optional(),
    phone: optionalPhone,
    alternatePhone: optionalPhone,
    website: optionalUrl,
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
    creditLimit: creditLimitField,
    paymentTermsDays: z.coerce
      .number()
      .int('Payment terms must be an integer')
      .min(0, 'Payment terms cannot be negative')
      .default(0),
    creditStatus: z.enum(['good', 'on_hold', 'blocked']).default('good'),
    creditNotes: z.string().trim().max(2000).optional().nullable(),
    notes: z.string().trim().optional().nullable(),
    addressLine1: z.string().trim().max(255).optional().nullable(),
    addressLine2: z.string().trim().max(255).optional().nullable(),
    area: z.string().trim().max(120).optional().nullable(),
    city: z.string().trim().max(100).optional().nullable(),
    state: z.string().trim().max(100).optional().nullable(),
    postalCode: z.string().trim().max(20).optional().nullable(),
    country: z.string().trim().max(64).optional().nullable(),
    dateOfBirth: z
      .string()
      .trim()
      .transform((val) => (val === '' ? null : val))
      .optional()
      .nullable(),
    contacts: z.array(z.any()).optional(),
    addresses: z.array(z.any()).optional(),
    billingAddress: z.any().optional(),
    shippingAddress: z.any().optional()
  })
);

export const updateCustomerSchema = z.preprocess(
  normalizeCustomerKeys,
  z.object({
    customerName: z.string().trim().min(2).max(255).optional(),
    customerType: z.enum(['individual', 'business']).optional(),
    displayName: z.string().trim().max(255).optional().nullable(),
    email: z
      .string()
      .trim()
      .transform((val) => (val === '' ? null : val))
      .pipe(emailSchema.nullable())
      .optional(),
    phone: optionalPhone,
    alternatePhone: optionalPhone,
    website: optionalUrl,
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
    creditLimit: creditLimitField,
    paymentTermsDays: z.coerce
      .number()
      .int()
      .min(0, 'Payment terms cannot be negative')
      .optional(),
    creditStatus: z.enum(['good', 'on_hold', 'blocked']).optional(),
    creditNotes: z.string().trim().max(2000).optional().nullable(),
    status: z.enum(['active', 'inactive']).optional(),
    notes: z.string().trim().optional().nullable(),
    addressLine1: z.string().trim().max(255).optional().nullable(),
    addressLine2: z.string().trim().max(255).optional().nullable(),
    area: z.string().trim().max(120).optional().nullable(),
    city: z.string().trim().max(100).optional().nullable(),
    state: z.string().trim().max(100).optional().nullable(),
    postalCode: z.string().trim().max(20).optional().nullable(),
    country: z.string().trim().max(64).optional().nullable(),
    dateOfBirth: z
      .string()
      .trim()
      .transform((val) => (val === '' ? null : val))
      .optional()
      .nullable()
  })
);

export const updateCreditTermsSchema = z.preprocess(
  normalizeCustomerKeys,
  z.object({
    creditLimit: creditLimitField,
    paymentTermsDays: z.coerce
      .number()
      .int('Payment terms must be an integer')
      .min(0, 'Payment terms cannot be negative')
      .optional(),
    currency: z.string().trim().length(3).toUpperCase().optional(),
    creditStatus: z.enum(['good', 'on_hold', 'blocked']).optional(),
    creditNotes: z.string().trim().max(2000).optional().nullable()
  })
);

export const checkDuplicatesSchema = z.preprocess(
  normalizeCustomerKeys,
  z.object({
    customerName: z.string().trim().optional(),
    email: z.string().trim().optional(),
    phone: z.string().trim().optional(),
    gstin: z.string().trim().optional(),
    pan: z.string().trim().optional()
  })
);

export const bulkCreateCustomersSchema = z.object({
  idempotencyKey: z.string().trim().max(128).optional(),
  customers: z
    .array(z.any())
    .min(1, 'Batch must contain at least one customer')
    .max(100, 'Maximum batch size is 100 customers')
});

export const listCustomersQuerySchema = z.preprocess(
  (raw) => {
    if (!raw || typeof raw !== 'object') return {};
    const out = { ...raw };
    if (out.customerType === undefined && out.customer_type !== undefined) {
      out.customerType = out.customer_type;
    }
    if (out.hasGstin === undefined && out.has_gstin !== undefined) {
      out.hasGstin = out.has_gstin;
    }
    if (out.tagId === undefined && out.tag_id !== undefined) {
      out.tagId = out.tag_id;
    }
    if (out.createdFrom === undefined && out.created_from !== undefined) {
      out.createdFrom = out.created_from;
    }
    if (out.createdTo === undefined && out.created_to !== undefined) {
      out.createdTo = out.created_to;
    }
    if (out.sortBy === undefined && out.sort_by !== undefined) {
      out.sortBy = out.sort_by;
    }
    if (out.sortOrder === undefined && out.sort_order !== undefined) {
      out.sortOrder = out.sort_order;
    }
    return out;
  },
  z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().max(100).optional(),
    status: z.enum(['active', 'inactive', 'archived']).optional(),
    customerType: z.enum(['individual', 'business']).optional(),
    category: z.string().trim().max(100).optional(),
    industry: z.string().trim().max(100).optional(),
    hasGstin: z.enum(['true', 'false']).optional(),
    tagId: z.string().trim().optional(),
    createdFrom: z.string().trim().optional(),
    createdTo: z.string().trim().optional(),
    sortBy: z
      .enum([
        'customerName',
        'customer_name',
        'customerCode',
        'customer_code',
        'createdAt',
        'created_at',
        'status',
        'creditLimit',
        'credit_limit'
      ])
      .default('created_at'),
    sortOrder: z.enum(['asc', 'desc', 'ASC', 'DESC']).default('DESC')
  })
);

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
  return validate(bulkCreateCustomersSchema, data);
}

export function validateListCustomersQuery(query) {
  return validate(listCustomersQuerySchema, query);
}
