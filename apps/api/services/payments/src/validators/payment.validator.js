import { z } from 'zod';
import { SUPPORTED_PAYMENT_METHODS } from '../constants/payment.constants.js';

export const recordPaymentSchema = z.object({
  customerId: z.string().uuid({ message: 'Valid customerId UUID is required' }),
  amount: z.union([z.string(), z.number()]).refine(
    (val) => {
      const num = Number(val);
      return !isNaN(num) && num > 0;
    },
    { message: 'Payment amount must be a positive number or decimal string' }
  ),
  currency: z.string().length(3).default('INR'),
  paymentMethod: z.enum(SUPPORTED_PAYMENT_METHODS, {
    errorMap: () => ({ message: `paymentMethod must be one of: ${SUPPORTED_PAYMENT_METHODS.join(', ')}` })
  }),
  paymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'paymentDate must be in YYYY-MM-DD format').optional(),
  externalReference: z.string().max(128).optional().nullable(),
  bankReference: z.string().max(128).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
  allocations: z
    .array(
      z.object({
        invoiceId: z.string().uuid({ message: 'invoiceId must be a valid UUID' }),
        amount: z.union([z.string(), z.number()]).refine(
          (val) => {
            const num = Number(val);
            return !isNaN(num) && num > 0;
          },
          { message: 'Allocation amount must be positive' }
        )
      })
    )
    .optional()
});

export const allocatePaymentSchema = z.object({
  allocations: z
    .array(
      z.object({
        invoiceId: z.string().uuid({ message: 'invoiceId must be a valid UUID' }),
        amount: z.union([z.string(), z.number()]).refine(
          (val) => {
            const num = Number(val);
            return !isNaN(num) && num > 0;
          },
          { message: 'Allocation amount must be positive' }
        )
      })
    )
    .min(1, 'At least one invoice allocation is required')
});

export const reverseAllocationSchema = z.object({
  reason: z.string().min(3, 'Reversal reason must be at least 3 characters').max(500)
});

export const reversePaymentSchema = z.object({
  reason: z.string().min(3, 'Reversal reason must be at least 3 characters').max(500),
  externalReference: z.string().max(128).optional()
});

export const refundPaymentSchema = z.object({
  amount: z.union([z.string(), z.number()]).refine(
    (val) => {
      const num = Number(val);
      return !isNaN(num) && num > 0;
    },
    { message: 'Refund amount must be positive' }
  ),
  reason: z.string().min(3, 'Refund reason must be at least 3 characters').max(500)
});

export const paymentQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  customerId: z.string().uuid().optional(),
  paymentMethod: z.string().optional(),
  paymentStatus: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional()
});
