import { z } from 'zod';
import {
  CHANNELS,
  COMMUNICATION_TYPES,
  COMMUNICATION_CATEGORIES,
  LANGUAGES,
  CONSENT_STATUSES,
  CONSENT_SOURCES
} from '../constants/communications.constants.js';

const UUID_SCHEMA = z.string().uuid();

export const SEND_MESSAGE_SCHEMA = z.object({
  customerId: UUID_SCHEMA.optional().nullable(),
  recipientName: z.string().min(1, 'Recipient name is required').max(255),
  recipientAddress: z.string().min(3, 'Recipient address (email or phone) is required').max(255),
  channel: z.nativeEnum(CHANNELS),
  communicationType: z.nativeEnum(COMMUNICATION_TYPES),
  communicationCategory: z.nativeEnum(COMMUNICATION_CATEGORIES).default(COMMUNICATION_CATEGORIES.TRANSACTIONAL),
  templateId: UUID_SCHEMA.optional().nullable(),
  templateCode: z.string().max(64).optional().nullable(),
  language: z.nativeEnum(LANGUAGES).default(LANGUAGES.EN),
  subject: z.string().max(255).optional().nullable(),
  body: z.string().optional().nullable(),
  variables: z.record(z.any()).default({}),
  contentReference: z.record(z.any()).optional().nullable(),
  scheduledAt: z.string().datetime().optional().nullable(),
  idempotencyKey: z.string().max(255).optional().nullable()
});

export const CREATE_TEMPLATE_SCHEMA = z.object({
  template_name: z.string().min(2).max(128),
  template_code: z.string().regex(/^[A-Z0-9_]+$/, 'Template code must contain uppercase letters, numbers, and underscores').max(64),
  channel: z.nativeEnum(CHANNELS),
  purpose: z.string().min(2).max(64),
  subject_template: z.string().max(255).optional().nullable(),
  body_template: z.string().min(5),
  language: z.nativeEnum(LANGUAGES).default(LANGUAGES.EN),
  provider_template_id: z.string().max(128).optional().nullable()
});

export const UPDATE_TEMPLATE_SCHEMA = z.object({
  template_name: z.string().min(2).max(128).optional(),
  subject_template: z.string().max(255).optional().nullable(),
  body_template: z.string().min(5).optional(),
  template_status: z.enum(['active', 'draft', 'archived']).optional(),
  provider_template_id: z.string().max(128).optional().nullable()
});

export const RECORD_CONSENT_SCHEMA = z.object({
  channel: z.nativeEnum(CHANNELS),
  communication_category: z.nativeEnum(COMMUNICATION_CATEGORIES).default(COMMUNICATION_CATEGORIES.TRANSACTIONAL),
  consent_source: z.nativeEnum(CONSENT_SOURCES).default(CONSENT_SOURCES.ONBOARDING),
  consent_reference: z.string().max(128).optional().nullable()
});

export const REVOKE_CONSENT_SCHEMA = z.object({
  channel: z.nativeEnum(CHANNELS),
  communication_category: z.nativeEnum(COMMUNICATION_CATEGORIES).default(COMMUNICATION_CATEGORIES.TRANSACTIONAL),
  reason: z.string().max(255).optional()
});
