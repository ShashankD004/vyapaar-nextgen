import { z } from 'zod';
import { uuidSchema } from '@vyapaar/shared';
import { CREDIT_NOTE_REASON_CODES } from '../constants/credit-note.constants.js';

const decimalPositiveSchema = z
  .union([z.number(), z.string()])
  .transform((v) => String(v).trim())
  .refine((v) => /^\d+(\.\d{1,4})?$/.test(v) && Number(v) > 0, {
    message: 'Value must be a positive decimal with up to 4 decimal places'
  });

const decimalNonNegativeSchema = z
  .union([z.number(), z.string()])
  .transform((v) => String(v).trim())
  .refine((v) => /^\d+(\.\d{1,4})?$/.test(v) && Number(v) >= 0, {
    message: 'Value must be a non-negative decimal'
  });

export const creditNoteLineInputSchema = z.object({
  originalInvoiceLineId: uuidSchema.optional().nullable(),
  productId: uuidSchema.optional().nullable(),
  skuSnapshot: z.string().trim().max(64).optional().nullable(),
  productNameSnapshot: z.string().trim().min(1).max(255).optional(),
  descriptionSnapshot: z.string().trim().max(2000).optional().nullable(),
  hsnSacSnapshot: z.string().trim().max(20).optional().nullable(),
  unitCodeSnapshot: z.string().trim().max(20).optional().nullable(),
  quantity: decimalPositiveSchema,
  unitPrice: decimalNonNegativeSchema.optional(),
  discount: decimalNonNegativeSchema.default('0'),
  taxCodeSnapshot: z.string().trim().max(40).optional().nullable(),
  taxRate: decimalNonNegativeSchema.optional()
});

export const createCreditNoteSchema = z.object({
  invoiceId: uuidSchema,
  issueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'issueDate must be YYYY-MM-DD').optional(),
  reasonCode: z.enum(CREDIT_NOTE_REASON_CODES),
  reasonDescription: z.string().trim().max(2000).optional().nullable(),
  supplierSnapshot: z
    .object({
      legalName: z.string().trim().min(1).max(255),
      gstin: z.string().trim().max(20).optional().nullable(),
      state: z.string().trim().max(100).optional().nullable()
    })
    .optional()
    .nullable(),
  lines: z.array(creditNoteLineInputSchema).min(1, 'At least one credit note line is required').max(100),
  idempotencyKey: z.string().trim().max(128).optional().nullable()
});

export const updateCreditNoteSchema = z.object({
  issueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'issueDate must be YYYY-MM-DD').optional(),
  reasonCode: z.enum(CREDIT_NOTE_REASON_CODES).optional(),
  reasonDescription: z.string().trim().max(2000).optional().nullable(),
  lines: z.array(creditNoteLineInputSchema).min(1).max(100).optional()
});

export const listCreditNotesQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z
    .enum([
      'DRAFT',
      'PENDING_APPROVAL',
      'APPROVED',
      'ISSUED',
      'PARTIALLY_APPLIED',
      'FULLY_APPLIED',
      'VOIDED'
    ])
    .optional(),
  customerId: uuidSchema.optional(),
  invoiceId: uuidSchema.optional(),
  dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(['created_at', 'issue_date', 'total_amount', 'credit_note_number', 'status']).default('created_at'),
  sortOrder: z.enum(['ASC', 'DESC', 'asc', 'desc']).default('DESC')
});

export const rejectCreditNoteSchema = z.object({
  reason: z.string().trim().min(3, 'Rejection reason is required').max(1000)
});

export const voidCreditNoteSchema = z.object({
  reason: z.string().trim().min(3, 'Void reason is required').max(1000)
});

export const applyCreditNoteSchema = z.object({
  amount: decimalPositiveSchema.optional(),
  notes: z.string().trim().max(1000).optional().nullable(),
  idempotencyKey: z.string().trim().max(128).optional().nullable()
});

export const approvalConfigSchema = z.object({
  autoApproveThreshold: decimalNonNegativeSchema,
  requireDualControl: z.boolean()
});

export const numberingConfigSchema = z.object({
  prefix: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .regex(/^[A-Za-z0-9-]+$/, 'Prefix may only contain letters, numbers, and hyphens')
    .transform((s) => s.toUpperCase())
});
