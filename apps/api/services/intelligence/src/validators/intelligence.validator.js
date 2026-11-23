import { z } from 'zod';
import { BadRequestError } from '@vyapaar/shared';

export const assessInvoiceRiskSchema = z.object({
  invoiceId: z.string().uuid('invoiceId must be a valid UUID')
});

export const simulationSchema = z.object({
  collection_rate_adjustment_percent: z.number().min(-100).max(100).optional(),
  delay_shift_days: z.number().min(0).max(365).optional(),
  promise_fulfillment_rate: z.number().min(0).max(1).optional()
});

export const recommendationActionSchema = z.object({
  action: z.enum(['accepted', 'dismissed', 'deferred', 'completed'], {
    errorMap: () => ({ message: 'action must be one of: accepted, dismissed, deferred, completed' })
  })
});

export const copilotInquirySchema = z.object({
  conversationId: z.string().uuid().optional(),
  message: z.string().min(1, 'message cannot be empty')
});

export const feedbackSchema = z.object({
  targetType: z.string().min(1),
  targetId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  feedbackText: z.string().optional()
});

export function validateBody(schema) {
  return (req, res, next) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (err) {
      if (err instanceof z.ZodError) {
        const details = err.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join(', ');
        return next(new BadRequestError(`Validation error: ${details}`));
      }
      return next(err);
    }
  };
}
