import { z } from 'zod';
import {
  CASE_STATUSES,
  CASE_TYPES,
  PRIORITIES,
  TASK_TYPES,
  ACTIVITY_TYPES,
  ACTIVITY_CHANNELS,
  PROMISE_SOURCES,
  DISPUTE_TYPES,
  DISPUTE_OUTCOMES,
  RULE_TYPES
} from '../constants/collections.constants.js';

const UUID_SCHEMA = z.string().uuid();
const POSITIVE_MONEY_SCHEMA = z.union([
  z.number().positive(),
  z.string().regex(/^\d+(\.\d{1,2})?$/, 'Must be a positive numeric amount with up to 2 decimal places')
]);

export const createCaseSchema = z.object({
  customerId: UUID_SCHEMA,
  invoiceId: UUID_SCHEMA.optional().nullable(),
  caseType: z.enum(Object.values(CASE_TYPES)).optional(),
  notes: z.string().max(2000).optional().nullable()
});

export const assignCollectorSchema = z.object({
  collectorId: UUID_SCHEMA,
  collectorName: z.string().min(1).max(255).optional().nullable()
});

export const updateStatusSchema = z.object({
  status: z.enum(Object.values(CASE_STATUSES)),
  reason: z.string().max(1000).optional().nullable()
});

export const updatePrioritySchema = z.object({
  priority: z.enum(Object.values(PRIORITIES)),
  reason: z.string().max(1000).optional().nullable()
});

export const closeCaseSchema = z.object({
  reason: z.string().min(3).max(1000)
});

export const createTaskSchema = z.object({
  caseId: UUID_SCHEMA,
  taskType: z.enum(Object.values(TASK_TYPES)).optional(),
  taskTitle: z.string().min(3).max(255),
  description: z.string().max(2000).optional().nullable(),
  priority: z.enum(Object.values(PRIORITIES)).optional(),
  dueAt: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}(T.*)?$/)),
  assignedTo: UUID_SCHEMA.optional().nullable(),
  assignedToName: z.string().max(255).optional().nullable()
});

export const createActivitySchema = z.object({
  activityType: z.enum(Object.values(ACTIVITY_TYPES)).optional(),
  channel: z.enum(Object.values(ACTIVITY_CHANNELS)).optional(),
  subject: z.string().min(3).max(255),
  description: z.string().min(3).max(5000),
  outcome: z.string().max(1000).optional().nullable(),
  activityAt: z.string().datetime().optional().nullable()
});

export const createPromiseSchema = z.object({
  caseId: UUID_SCHEMA,
  invoiceId: UUID_SCHEMA,
  promisedAmount: POSITIVE_MONEY_SCHEMA,
  currency: z.string().length(3).optional(),
  promisedPaymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be in YYYY-MM-DD format'),
  promiseSource: z.enum(Object.values(PROMISE_SOURCES)).optional(),
  notes: z.string().max(2000).optional().nullable()
});

export const createDisputeSchema = z.object({
  caseId: UUID_SCHEMA,
  invoiceId: UUID_SCHEMA,
  disputeType: z.enum(Object.values(DISPUTE_TYPES)).optional(),
  description: z.string().min(3).max(5000),
  disputeAmount: POSITIVE_MONEY_SCHEMA,
  currency: z.string().length(3).optional()
});

export const resolveDisputeSchema = z.object({
  resolutionNotes: z.string().min(3).max(5000),
  resolutionOutcome: z.enum(Object.values(DISPUTE_OUTCOMES))
});

export const createRuleSchema = z.object({
  ruleName: z.string().min(3).max(150),
  description: z.string().max(1000).optional().nullable(),
  ruleType: z.enum(Object.values(RULE_TYPES)),
  triggerConfiguration: z.record(z.any()).optional().default({}),
  actionConfiguration: z.record(z.any()).optional().default({}),
  isEnabled: z.boolean().optional().default(true)
});

export function validate(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const err = new Error(result.error.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join(', '));
      err.statusCode = 400;
      err.isOperational = true;
      return next(err);
    }
    req.body = result.data;
    return next();
  };
}
