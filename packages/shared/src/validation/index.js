/**
 * Vyapaar NextGEN - Common Validation Primitives
 * Reusable Zod schemas and validation helpers across services.
 */

import { z } from 'zod';
import { ValidationError } from '../errors/index.js';

// Common scalar primitives
export const uuidSchema = z.string().uuid({ message: 'Invalid UUID format' });

export const emailSchema = z.string().email({ message: 'Invalid email address' }).toLowerCase();

export const phoneSchema = z
  .string()
  .regex(/^\+?[1-9]\d{1,14}$/, { message: 'Invalid phone number format (E.164)' });

export const currencySchema = z
  .string()
  .length(3, { message: 'Currency code must be a 3-letter ISO code' })
  .toUpperCase();

// Indian tax / business identifiers
export const gstinSchema = z
  .string()
  .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, {
    message: 'Invalid Indian GSTIN format'
  });

export const panSchema = z
  .string()
  .regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, { message: 'Invalid Indian PAN format' });

// Common query params schemas
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.string().optional().default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc')
});

export const dateRangeSchema = z
  .object({
    startDate: z.string().datetime({ message: 'Start date must be an ISO 8601 string' }),
    endDate: z.string().datetime({ message: 'End date must be an ISO 8601 string' })
  })
  .refine((data) => new Date(data.startDate) <= new Date(data.endDate), {
    message: 'startDate must be before or equal to endDate',
    path: ['startDate']
  });

// Event Envelope schema
export const eventEnvelopeSchema = z.object({
  id: z.string().uuid(),
  specversion: z.literal('1.0'),
  type: z.string().min(1),
  source: z.string().min(1),
  time: z.string().datetime(),
  datacontenttype: z.literal('application/json').default('application/json'),
  correlationId: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
  data: z.unknown()
});

/**
 * Validates data against a Zod schema.
 * Throws a formatted ValidationError if parsing fails.
 * @template T
 * @param {z.ZodType<T>} schema
 * @param {unknown} data
 * @returns {T}
 */
export function validate(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details = result.error.errors.map((err) => ({
      path: err.path.join('.'),
      message: err.message,
      code: err.code
    }));
    throw new ValidationError('Validation failed', details);
  }
  return result.data;
}

/**
 * Safe validation helper without throwing.
 * @template T
 * @param {z.ZodType<T>} schema
 * @param {unknown} data
 * @returns {{ success: true, data: T } | { success: false, errors: Array<{ path: string, message: string }> }}
 */
export function safeValidate(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    return {
      success: false,
      errors: result.error.errors.map((err) => ({
        path: err.path.join('.'),
        message: err.message
      }))
    };
  }
  return {
    success: true,
    data: result.data
  };
}

