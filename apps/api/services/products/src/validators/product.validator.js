import { z } from 'zod';
import { uuidSchema, currencySchema } from '@vyapaar/shared';

function normalizeMoneyValue(val) {
  if (val === undefined) return undefined;
  if (val === null || val === '') return null;
  const numStr = typeof val === 'number' ? val.toFixed(2) : String(val).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(numStr)) {
    return NaN;
  }
  const paise = Number.parseFloat(numStr);
  if (!Number.isFinite(paise) || paise < 0) return NaN;
  // Format deterministically with 2 decimal places using string splitting to avoid float rounding
  const [intPart, decPart = ''] = numStr.split('.');
  return `${BigInt(intPart).toString()}.${decPart.padEnd(2, '0')}`;
}

export const nonNegativeMoneySchema = z
  .union([z.number(), z.string()])
  .transform((val, ctx) => {
    const normalized = normalizeMoneyValue(val);
    if (normalized === null || Number.isNaN(normalized)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Amount must be a non-negative decimal with at most 2 decimal places'
      });
      return z.NEVER;
    }
    return normalized;
  });

export const nullableMoneySchema = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((val, ctx) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    const normalized = normalizeMoneyValue(val);
    if (Number.isNaN(normalized)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Cost must be a non-negative decimal with at most 2 decimal places'
      });
      return z.NEVER;
    }
    return normalized;
  });

const metadataSchema = z
  .record(z.string().max(64), z.union([z.string().max(500), z.number(), z.boolean(), z.null()]))
  .refine((obj) => Object.keys(obj).length <= 20, {
    message: 'Metadata cannot contain more than 20 attributes'
  })
  .optional()
  .nullable();

const skuSchema = z
  .string()
  .trim()
  .min(2)
  .max(64)
  .regex(/^[A-Za-z0-9._-]+$/, 'SKU may only contain letters, numbers, dots, underscores, and hyphens')
  .transform((s) => s.toUpperCase());

const hsnSacSchema = z
  .string()
  .trim()
  .regex(/^[0-9]{4,8}$/, 'HSN/SAC code must be 4 to 8 numeric digits')
  .optional()
  .nullable()
  .or(z.literal('').transform(() => null));

export const createProductSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required').max(255),
  sku: skuSchema.optional().nullable().or(z.literal('').transform(() => null)),
  productType: z.enum(['good', 'service']).default('good'),
  description: z.string().trim().max(4000).optional().nullable(),
  categoryId: uuidSchema.optional().nullable().or(z.literal('').transform(() => null)),
  subcategoryId: uuidSchema.optional().nullable().or(z.literal('').transform(() => null)),
  unitId: uuidSchema.optional().nullable().or(z.literal('').transform(() => null)),
  taxCategoryId: uuidSchema.optional().nullable().or(z.literal('').transform(() => null)),
  hsnSacCode: hsnSacSchema,
  sellingPrice: nonNegativeMoneySchema,
  purchaseCost: nullableMoneySchema,
  currency: currencySchema.default('INR'),
  isTaxInclusive: z.boolean().default(false),
  trackInventory: z.boolean().default(false),
  reorderLevel: z.coerce.number().int().min(0).optional().nullable(),
  metadata: metadataSchema
});

export const updateProductSchema = z
  .object({
    name: z.string().trim().min(1).max(255).optional(),
    sku: skuSchema.optional(),
    productType: z.enum(['good', 'service']).optional(),
    description: z.string().trim().max(4000).optional().nullable(),
    categoryId: uuidSchema.optional().nullable().or(z.literal('').transform(() => null)),
    subcategoryId: uuidSchema.optional().nullable().or(z.literal('').transform(() => null)),
    unitId: uuidSchema.optional().nullable().or(z.literal('').transform(() => null)),
    taxCategoryId: uuidSchema.optional().nullable().or(z.literal('').transform(() => null)),
    hsnSacCode: hsnSacSchema,
    sellingPrice: nonNegativeMoneySchema.optional(),
    purchaseCost: nullableMoneySchema,
    currency: currencySchema.optional(),
    isTaxInclusive: z.boolean().optional(),
    trackInventory: z.boolean().optional(),
    reorderLevel: z.coerce.number().int().min(0).optional().nullable(),
    priceChangeReason: z.string().trim().max(255).optional().nullable(),
    metadata: metadataSchema
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update'
  });

export const listProductsQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z.enum(['active', 'archived']).optional(),
  productType: z.enum(['good', 'service']).optional(),
  categoryId: uuidSchema.optional(),
  subcategoryId: uuidSchema.optional(),
  taxCategoryId: uuidSchema.optional(),
  unitId: uuidSchema.optional(),
  trackInventory: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((v) => v === true || v === 'true')
    .optional(),
  includeArchived: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((v) => v === true || v === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(['name', 'sku', 'selling_price', 'created_at', 'updated_at']).default('created_at'),
  sortOrder: z.enum(['ASC', 'DESC', 'asc', 'desc']).default('DESC')
});

export const duplicateCheckSchema = z.object({
  sku: z.string().trim().max(64).optional(),
  name: z.string().trim().max(255).optional(),
  hsnSacCode: z.string().trim().max(20).optional(),
  excludeId: uuidSchema.optional()
});

export const bulkCreateProductsSchema = z.object({
  items: z.array(createProductSchema).min(1).max(100)
});

export const importPreviewSchema = z.object({
  items: z.array(z.record(z.any())).min(1, 'At least one item row is required').max(500)
});

export const importExecuteSchema = z.object({
  items: z.array(z.record(z.any())).min(1, 'At least one item row is required').max(500),
  duplicateStrategy: z
    .enum(['reject_duplicates', 'skip_existing', 'update_existing'])
    .default('reject_duplicates')
});

export const exportProductsQuerySchema = listProductsQuerySchema.extend({
  format: z.enum(['csv', 'json']).default('json')
});
