import { z } from 'zod';
import { uuidSchema, currencySchema } from '@vyapaar/shared';

function decimalStringSchema({ min = '0', maxDecimals = 4, label = 'Value' } = {}) {
  return z.union([z.number(), z.string()]).transform((val, ctx) => {
    const str = typeof val === 'number' ? val.toString() : String(val).trim();
    const regex = new RegExp(`^\\d+(?:\\.\\d{1,${maxDecimals}})?$`);
    if (!regex.test(str)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${label} must be a non-negative decimal with at most ${maxDecimals} decimal places`
      });
      return z.NEVER;
    }
    if (Number(str) < Number(min)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${label} must be at least ${min}`
      });
      return z.NEVER;
    }
    return str;
  });
}

const invoiceLineSchema = z.object({
  productId: uuidSchema.optional().nullable().or(z.literal('').transform(() => null)),
  sku: z.string().trim().max(64).optional().nullable(),
  name: z.string().trim().min(1, 'Line item name is required').max(255).optional(),
  description: z.string().trim().max(1000).optional().nullable(),
  hsnSacCode: z.string().trim().max(20).optional().nullable(),
  unitCode: z.string().trim().max(20).optional().nullable(),
  quantity: decimalStringSchema({ min: '0.0001', maxDecimals: 4, label: 'Quantity' }),
  unitPrice: decimalStringSchema({ min: '0', maxDecimals: 4, label: 'Unit price' }).optional(),
  discountType: z.enum(['none', 'percentage', 'fixed']).default('none'),
  discountValue: decimalStringSchema({ min: '0', maxDecimals: 2, label: 'Line discount' }).default('0.00'),
  taxRate: decimalStringSchema({ min: '0', maxDecimals: 2, label: 'Tax rate' }).default('0.00')
});

const dateOnlySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format');

const customerSnapshotSchema = z
  .object({
    customer_code: z.string().max(64).optional().nullable(),
    customer_name: z.string().trim().min(1).max(255),
    gstin: z.string().max(20).optional().nullable(),
    pan: z.string().max(20).optional().nullable(),
    email: z.string().max(255).optional().nullable(),
    phone: z.string().max(50).optional().nullable(),
    billing_address: z.record(z.any()).optional().nullable()
  })
  .optional();

export const createInvoiceDraftSchema = z
  .object({
    customerId: uuidSchema,
    customerSnapshot: customerSnapshotSchema,
    supplyType: z.enum(['intra_state', 'inter_state', 'export']).default('intra_state'),
    placeOfSupply: z.string().trim().max(100).optional().nullable(),
    poNumber: z.string().trim().max(80).optional().nullable(),
    issueDate: dateOnlySchema.optional(),
    dueDate: dateOnlySchema.optional(),
    paymentTermsDays: z.coerce.number().int().min(0).max(365).default(30),
    currency: currencySchema.default('INR'),
    discountType: z.enum(['none', 'percentage', 'fixed']).default('none'),
    discountValue: decimalStringSchema({ min: '0', maxDecimals: 3, label: 'Discount' }).default('0.00'),
    roundOff: z
      .union([z.number(), z.string()])
      .optional()
      .transform((v) => (v === undefined || v === null || v === '' ? '0.00' : String(v).trim())),
    notes: z.string().trim().max(4000).optional().nullable(),
    termsAndConditions: z.string().trim().max(4000).optional().nullable(),
    lines: z.array(invoiceLineSchema).min(1, 'At least one invoice line is required').max(200)
  })
  .refine(
    (data) => {
      if (data.issueDate && data.dueDate) {
        return data.dueDate >= data.issueDate;
      }
      return true;
    },
    { message: 'Due date cannot be earlier than issue date', path: ['dueDate'] }
  );

export const updateInvoiceDraftSchema = z.object({
  customerId: uuidSchema.optional(),
  customerSnapshot: customerSnapshotSchema,
  supplyType: z.enum(['intra_state', 'inter_state', 'export']).optional(),
  placeOfSupply: z.string().trim().max(100).optional().nullable(),
  poNumber: z.string().trim().max(80).optional().nullable(),
  issueDate: dateOnlySchema.optional(),
  dueDate: dateOnlySchema.optional(),
  paymentTermsDays: z.coerce.number().int().min(0).max(365).optional(),
  currency: currencySchema.optional(),
  discountType: z.enum(['none', 'percentage', 'fixed']).optional(),
  discountValue: decimalStringSchema({ min: '0', maxDecimals: 3, label: 'Discount' }).optional(),
  roundOff: z
    .union([z.number(), z.string()])
    .optional()
    .transform((v) => (v === undefined || v === null || v === '' ? undefined : String(v).trim())),
  notes: z.string().trim().max(4000).optional().nullable(),
  termsAndConditions: z.string().trim().max(4000).optional().nullable(),
  lines: z.array(invoiceLineSchema).min(1).max(200).optional()
});

export const voidInvoiceSchema = z.object({
  reason: z.string().trim().min(3, 'Void reason must be at least 3 characters').max(500)
});

export const numberingConfigSchema = z.object({
  prefix: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .regex(/^[A-Za-z0-9_-]+$/, 'Prefix may only contain letters, numbers, underscores, and hyphens')
    .transform((v) => v.toUpperCase())
    .optional(),
  numberingFormat: z
    .string()
    .trim()
    .min(5)
    .max(64)
    .refine((val) => val.includes('{SEQ}'), 'Numbering format must contain {SEQ} placeholder')
    .optional(),
  paddingLength: z.coerce.number().int().min(3).max(10).optional(),
  resetPolicy: z.enum(['never', 'financial_year', 'calendar_year']).optional(),
  financialYear: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}$/, 'Financial year must match YYYY-YY format (e.g. 2026-27)')
    .optional()
});

export const listInvoicesQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z.enum(['draft', 'issued', 'partially_paid', 'paid', 'voided']).optional(),
  customerId: uuidSchema.optional(),
  currency: currencySchema.optional(),
  dateFrom: dateOnlySchema.optional(),
  dateTo: dateOnlySchema.optional(),
  overdueOnly: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((v) => v === true || v === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z
    .enum([
      'issue_date',
      'due_date',
      'grand_total',
      'balance_due',
      'invoice_number',
      'created_at',
      'updated_at'
    ])
    .default('created_at'),
  sortOrder: z.enum(['ASC', 'DESC', 'asc', 'desc']).default('DESC')
});
