import { z } from 'zod';
import { AUDIT_OUTCOMES, ACTOR_TYPES } from '../constants/audit.constants.js';

export const queryAuditSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  actor_id: z.string().optional(),
  actor_type: z.nativeEnum(ACTOR_TYPES).optional(),
  action: z.string().optional(),
  category: z.string().optional(),
  resource_type: z.string().optional(),
  resource_id: z.string().optional(),
  service_name: z.string().optional(),
  outcome: z.nativeEnum(AUDIT_OUTCOMES).optional(),
  start_date: z.string().datetime({ offset: true }).optional().or(z.string().regex(/^\d{4}-\d{2}-\d{2}/).optional()),
  end_date: z.string().datetime({ offset: true }).optional().or(z.string().regex(/^\d{4}-\d{2}-\d{2}/).optional()),
  correlation_id: z.string().optional(),
  search: z.string().optional()
});

export const createAuditEventSchema = z.object({
  action: z.string().min(1, 'Action is required'),
  category: z.string().default('general'),
  resource_type: z.string().min(1, 'Resource type is required'),
  resource_id: z.string().nullable().optional(),
  actor_id: z.string().optional(),
  actor_type: z.string().default('user'),
  actor_display_name: z.string().nullable().optional(),
  service_name: z.string().default('audit-service'),
  outcome: z.nativeEnum(AUDIT_OUTCOMES).default('SUCCESS'),
  reason: z.string().nullable().optional(),
  metadata: z.record(z.any()).nullable().optional(),
  before_snapshot: z.record(z.any()).nullable().optional(),
  after_snapshot: z.record(z.any()).nullable().optional(),
  correlation_id: z.string().nullable().optional(),
  occurred_at: z.string().datetime().optional().or(z.date().optional())
});

export const verifyIntegritySchema = z.object({
  from_sequence: z.coerce.number().int().min(1).optional(),
  to_sequence: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(10000).default(1000)
});

export const exportAuditSchema = z.object({
  format: z.enum(['csv', 'json']).default('csv'),
  actor_id: z.string().optional(),
  action: z.string().optional(),
  category: z.string().optional(),
  resource_type: z.string().optional(),
  resource_id: z.string().optional(),
  outcome: z.nativeEnum(AUDIT_OUTCOMES).optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  search: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(10000).default(5000)
});
