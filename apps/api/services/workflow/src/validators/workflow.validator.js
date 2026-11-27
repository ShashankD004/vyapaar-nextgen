import { z } from 'zod';

const conditionSchema = z.lazy(() =>
  z.object({
    op: z.enum(['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'contains', 'exists', 'and', 'or']),
    field: z.string().regex(/^[a-zA-Z0-9_.]+$/).optional(),
    value: z.any().optional(),
    conditions: z.array(conditionSchema).optional()
  })
);

const stepSchema = z.object({
  stepKey: z.string().min(1).max(100),
  stepName: z.string().min(1).max(200),
  stepType: z.enum(['approval', 'parallel_approval', 'domain_action']).default('approval'),
  assignedRole: z.string().max(80).optional().nullable(),
  assignedUserId: z.string().uuid().optional().nullable(),
  requiredPermission: z.string().max(120).optional().nullable(),
  requiredApprovals: z.number().int().min(1).optional(),
  approvers: z
    .array(
      z.object({
        assignedRole: z.string().max(80).optional().nullable(),
        assignedUserId: z.string().uuid().optional().nullable(),
        requiredPermission: z.string().max(120).optional().nullable()
      })
    )
    .optional(),
  actionTarget: z.string().max(120).optional().nullable(),
  slaHours: z.number().positive().optional().nullable(),
  escalateToRole: z.string().max(80).optional().nullable(),
  condition: conditionSchema.optional().nullable()
});

export const createDefinitionSchema = z.object({
  code: z.string().min(2).max(100).regex(/^[a-z0-9_]+$/),
  name: z.string().min(2).max(200),
  description: z.string().max(1000).optional(),
  domain: z.string().min(2).max(64).default('general'),
  triggerEvent: z.string().max(120).optional().nullable(),
  allowSelfApproval: z.boolean().default(false),
  steps: z.array(stepSchema).min(1)
});

export const startInstanceSchema = z.object({
  definitionCode: z.string().min(2).max(100).optional(),
  definitionId: z.string().uuid().optional(),
  entityType: z.string().min(2).max(80),
  entityId: z.string().min(1).max(120),
  triggerEvent: z.string().max(120).optional(),
  contextPayload: z.record(z.any()).default({})
});

export const taskDecisionSchema = z.object({
  comment: z.string().max(1000).optional(),
  reassignToUserId: z.string().uuid().optional(),
  reassignToRole: z.string().max(80).optional()
});
