import { z } from 'zod';
import { validate } from '@vyapaar/shared';

const settingsSchema = z.object({
  default_currency: z.string().length(3).toUpperCase().optional(),
  timezone: z.string().min(1).max(50).optional(),
  date_format: z.string().min(1).max(20).optional(),
  fiscal_year_start_month: z.number().int().min(1).max(12).optional(),
  default_language: z.string().min(2).max(10).optional(),
  notification_preferences: z.record(z.unknown()).optional()
}).optional();

export const createOrganizationSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(150),
  legal_name: z.string().trim().max(200).optional(),
  organization_code: z
    .string()
    .trim()
    .min(2, 'Organization code must be at least 2 characters')
    .max(50)
    .regex(/^[a-z0-9-]+$/, 'Organization code may only contain lowercase alphanumeric characters and hyphens')
    .toLowerCase(),
  business_email: z.string().trim().email('Invalid email address').optional(),
  business_phone: z.string().trim().max(50).optional(),
  website: z.string().trim().max(255).optional(),
  gstin: z
    .string()
    .trim()
    .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid Indian GSTIN format')
    .optional(),
  business_address: z.record(z.unknown()).optional(),
  country: z.string().trim().max(10).default('IN'),
  settings: settingsSchema
});

export const updateOrganizationSchema = z.object({
  name: z.string().trim().min(2).max(150).optional(),
  legal_name: z.string().trim().max(200).optional(),
  business_email: z.string().trim().email('Invalid email address').optional(),
  business_phone: z.string().trim().max(50).optional(),
  website: z.string().trim().max(255).optional(),
  gstin: z
    .string()
    .trim()
    .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid Indian GSTIN format')
    .optional(),
  business_address: z.record(z.unknown()).optional(),
  country: z.string().trim().max(10).optional()
});

export const updateSettingsSchema = z.object({
  default_currency: z.string().trim().length(3).toUpperCase().optional(),
  timezone: z.string().trim().min(1).max(50).optional(),
  date_format: z.string().trim().min(1).max(20).optional(),
  fiscal_year_start_month: z.number().int().min(1).max(12).optional(),
  default_language: z.string().trim().min(2).max(10).optional(),
  notification_preferences: z.record(z.unknown()).optional()
});

export const suspendOrganizationSchema = z.object({
  reason: z.string().trim().max(500).optional()
});

export function validateCreateOrganization(data) {
  return validate(createOrganizationSchema, data);
}

export function validateUpdateOrganization(data) {
  return validate(updateOrganizationSchema, data);
}

export function validateUpdateSettings(data) {
  return validate(updateSettingsSchema, data);
}

export function validateSuspendOrganization(data) {
  return validate(suspendOrganizationSchema, data);
}

