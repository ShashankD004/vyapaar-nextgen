import { z } from 'zod';
import { uuidSchema } from '@vyapaar/shared';
import { REPORT_CATEGORIES } from '../constants/report-catalogue.js';

const emptyToUndefined = (val) => (val === '' || val === null ? undefined : val);

export const runReportSchema = z.object({
  format: z.enum(['json', 'csv', 'xlsx', 'pdf']).default('json'),
  executionMode: z
    .enum(['live', 'snapshot', 'sync', 'async'])
    .default('live')
    .transform((v) => (v === 'sync' ? 'live' : v === 'async' ? 'snapshot' : v)),
  timezone: z.string().trim().min(2).max(64).default('Asia/Kolkata'),
  filters: z
    .object({
      dateFrom: z.preprocess(emptyToUndefined, z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
      dateTo: z.preprocess(emptyToUndefined, z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
      asOfDate: z.preprocess(emptyToUndefined, z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
      currency: z.preprocess(emptyToUndefined, z.string().trim().length(3).optional()),
      customerId: z.preprocess(emptyToUndefined, uuidSchema.optional()),
      status: z.preprocess(emptyToUndefined, z.string().trim().max(40).optional()),
      productType: z.preprocess(emptyToUndefined, z.enum(['good', 'service']).optional()),
      category: z.preprocess(emptyToUndefined, z.string().trim().max(40).optional())
    })
    .optional()
    .default({}),
  selectedColumns: z.array(z.string().trim().min(1).max(64)).optional()
});

export const createCustomReportSchema = z.object({
  reportCode: z
    .string()
    .trim()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9_]+$/, 'reportCode must be lowercase alphanumeric/underscore'),
  name: z.string().trim().min(3).max(180),
  description: z.string().trim().max(1000).optional(),
  category: z.enum(REPORT_CATEGORIES),
  baseReportCode: z.string().trim().min(2).max(80),
  allowedColumns: z.array(z.string().trim().min(1)).min(1)
});

export const createScheduleSchema = z.object({
  reportCode: z.string().trim().min(2).max(80),
  name: z.string().trim().min(2).max(180),
  frequency: z.enum(['daily', 'weekly', 'monthly']),
  runTime: z.string().regex(/^\d{2}:\d{2}$/, 'runTime must be HH:mm').default('09:00'),
  dayOfWeek: z.coerce.number().int().min(0).max(6).optional().nullable(),
  dayOfMonth: z.coerce.number().int().min(1).max(28).optional().nullable(),
  timezone: z.string().trim().min(2).max(64).default('Asia/Kolkata'),
  format: z.enum(['json', 'csv', 'xlsx', 'pdf']).default('pdf'),
  filters: z.record(z.any()).optional().default({}),
  recipientUserIds: z.array(uuidSchema).max(50).optional().default([]),
  isEnabled: z.boolean().default(true)
});

export const updateScheduleSchema = z.object({
  name: z.string().trim().min(2).max(180).optional(),
  frequency: z.enum(['daily', 'weekly', 'monthly']).optional(),
  runTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  timezone: z.string().trim().min(2).max(64).optional(),
  format: z.enum(['json', 'csv', 'xlsx', 'pdf']).optional(),
  isEnabled: z.boolean().optional(),
  recipientUserIds: z.array(uuidSchema).min(1).max(50).optional()
});
