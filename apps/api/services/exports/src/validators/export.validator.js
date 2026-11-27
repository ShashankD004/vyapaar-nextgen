import { z } from 'zod';
import { EXPORT_FORMATS, EXPORT_TEMPLATES } from '../constants/export-templates.js';

const validExportTypes = Object.keys(EXPORT_TEMPLATES);

export const createExportSchema = z.object({
  exportName: z.string().trim().min(1).max(180).optional(),
  exportType: z.enum(validExportTypes),
  format: z.enum(EXPORT_FORMATS),
  filters: z
    .object({
      status: z.string().trim().max(50).optional(),
      dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      q: z.string().trim().max(120).optional()
    })
    .optional()
    .default({}),
  selectedColumns: z.array(z.string().trim().min(1).max(64)).optional(),
  idempotencyKey: z.string().trim().max(128).optional().nullable()
});

export const listExportsQuerySchema = z.object({
  exportType: z.enum(validExportTypes).optional(),
  status: z.enum(['QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED', 'EXPIRED']).optional(),
  format: z.enum(EXPORT_FORMATS).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});
