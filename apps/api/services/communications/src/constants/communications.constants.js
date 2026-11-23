/**
 * Vyapaar NextGEN — Communications Microservice Constants
 * Master enums, status lifecycles, channel classifications, and domain events
 */

export const CHANNELS = Object.freeze({
  EMAIL: 'email',
  SMS: 'sms',
  WHATSAPP: 'whatsapp'
});

export const COMMUNICATION_TYPES = Object.freeze({
  INVOICE_ISSUED: 'invoice_issued',
  PAYMENT_CONFIRMATION: 'payment_confirmation',
  COLLECTION_REMINDER: 'collection_reminder',
  PROMISE_CONFIRMATION: 'promise_confirmation',
  PROMISE_BROKEN_ALERT: 'promise_broken_alert',
  DISPUTE_UPDATE: 'dispute_update',
  INTERNAL_ALERT: 'internal_alert',
  CUSTOM_MESSAGE: 'custom_message'
});

export const COMMUNICATION_CATEGORIES = Object.freeze({
  TRANSACTIONAL: 'transactional',
  PROMOTIONAL: 'promotional',
  RELATIONSHIP: 'relationship'
});

export const COMMUNICATION_STATUSES = Object.freeze({
  PENDING: 'pending',
  QUEUED: 'queued',
  SUBMITTED: 'submitted',
  ACCEPTED_BY_PROVIDER: 'accepted_by_provider',
  DELIVERED: 'delivered',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
  SUPPRESSED: 'suppressed'
});

export const ATTEMPT_STATUSES = Object.freeze({
  PENDING: 'pending',
  SUCCESS: 'success',
  TEMPORARY_FAILURE: 'temporary_failure',
  PERMANENT_FAILURE: 'permanent_failure'
});

export const CONSENT_STATUSES = Object.freeze({
  GRANTED: 'granted',
  REVOKED: 'revoked',
  UNSPECIFIED: 'unspecified'
});

export const CONSENT_SOURCES = Object.freeze({
  ONBOARDING: 'onboarding',
  CONTRACT: 'contract',
  WEB_FORM: 'web_form',
  EXPLICIT_OPTOUT: 'explicit_optout',
  MANUAL_OVERRIDE: 'manual_override'
});

export const LANGUAGES = Object.freeze({
  EN: 'en',
  KN: 'kn', // Kannada (Karnataka)
  HI: 'hi'  // Hindi
});

export const ACTIVITY_TYPES = Object.freeze({
  REQUESTED: 'requested',
  QUEUED: 'queued',
  SUBMITTED: 'submitted',
  ACCEPTED: 'accepted',
  DELIVERED: 'delivered',
  FAILED: 'failed',
  RETRY_SCHEDULED: 'retry_scheduled',
  CONSENT_RECORDED: 'consent_recorded',
  CONSENT_REVOKED: 'consent_revoked',
  CANCELLED: 'cancelled'
});

export const DOMAIN_EVENTS = Object.freeze({
  REQUESTED: 'vyapaar.communication.requested',
  QUEUED: 'vyapaar.communication.queued',
  SUBMITTED: 'vyapaar.communication.submitted',
  DELIVERED: 'vyapaar.communication.delivered',
  FAILED: 'vyapaar.communication.failed',
  CANCELLED: 'vyapaar.communication.cancelled',
  CONSENT_RECORDED: 'vyapaar.communication.consent_recorded',
  CONSENT_REVOKED: 'vyapaar.communication.consent_revoked'
});

export const ROUTING_KEYS = Object.freeze({
  REQUESTED: 'communication.requested.v1',
  QUEUED: 'communication.queued.v1',
  SUBMITTED: 'communication.submitted.v1',
  DELIVERED: 'communication.delivered.v1',
  FAILED: 'communication.failed.v1',
  CANCELLED: 'communication.cancelled.v1',
  CONSENT_RECORDED: 'communication.consent_recorded.v1',
  CONSENT_REVOKED: 'communication.consent_revoked.v1'
});

export const PROVIDERS = Object.freeze({
  MOCK_EMAIL: 'mock_email',
  MOCK_SMS: 'mock_sms',
  MOCK_WHATSAPP: 'mock_whatsapp',
  SMTP: 'smtp',
  SES: 'aws_ses',
  TWILIO_SMS: 'twilio_sms',
  GUPSHUP_SMS: 'gupshup_sms',
  META_WHATSAPP: 'meta_cloud_whatsapp',
  GUPSHUP_WHATSAPP: 'gupshup_whatsapp'
});
