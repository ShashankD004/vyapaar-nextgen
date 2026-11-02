/**
 * Vyapaar NextGEN - Event Envelope Contracts
 * Adheres to CloudEvents v1.0 specification for distributed event messaging.
 */

import { randomUUID } from 'node:crypto';

/**
 * Standard Event Envelope for all Vyapaar NextGEN asynchronous messaging.
 * @typedef {object} EventEnvelope
 * @property {string} id - Unique UUID v4 for the event
 * @property {string} specversion - CloudEvents version, standard '1.0'
 * @property {string} type - Event domain type (e.g., 'vyapaar.invoice.created')
 * @property {string} source - Originating service URI (e.g., '/services/invoicing')
 * @property {string} time - ISO 8601 timestamp
 * @property {string} datacontenttype - MIME type, default 'application/json'
 * @property {any} data - Business payload
 * @property {string} [correlationId] - Distributed tracing identifier
 * @property {object} [metadata] - Contextual metadata (tenantId, userId, schemaVersion)
 */

/**
 * Factory function to construct a compliant event envelope.
 * @param {object} params
 * @param {string} params.type - Fully qualified event name
 * @param {string} params.source - Producer identifier
 * @param {any} params.data - Event payload
 * @param {string} [params.correlationId] - Trace correlation ID
 * @param {object} [params.metadata] - Extra context (tenantId, userId, schemaVersion)
 * @returns {EventEnvelope}
 */
export function createEventEnvelope({
  type,
  source,
  data = {},
  correlationId = randomUUID(),
  metadata = {}
}) {
  if (!type || typeof type !== 'string') {
    throw new Error('Event "type" is required and must be a non-empty string');
  }
  if (!source || typeof source !== 'string') {
    throw new Error('Event "source" is required and must be a non-empty string');
  }

  return {
    id: randomUUID(),
    specversion: '1.0',
    type,
    source,
    time: new Date().toISOString(),
    datacontenttype: 'application/json',
    correlationId,
    metadata: {
      schemaVersion: '1.0.0',
      ...metadata
    },
    data
  };
}

/**
 * Validates that an incoming message conforms to the Event Envelope contract.
 * @param {any} envelope
 * @returns {{ valid: boolean, errors?: string[] }}
 */
export function validateEventEnvelope(envelope) {
  const errors = [];

  if (!envelope || typeof envelope !== 'object') {
    return { valid: false, errors: ['Envelope must be a non-null object'] };
  }

  if (typeof envelope.id !== 'string' || !envelope.id.trim()) {
    errors.push('Missing or invalid "id" field');
  }
  if (envelope.specversion !== '1.0') {
    errors.push('Invalid "specversion": expected "1.0"');
  }
  if (typeof envelope.type !== 'string' || !envelope.type.trim()) {
    errors.push('Missing or invalid "type" field');
  }
  if (typeof envelope.source !== 'string' || !envelope.source.trim()) {
    errors.push('Missing or invalid "source" field');
  }
  if (typeof envelope.time !== 'string' || Number.isNaN(Date.parse(envelope.time))) {
    errors.push('Missing or invalid ISO "time" timestamp');
  }
  if (envelope.datacontenttype && envelope.datacontenttype !== 'application/json') {
    errors.push('Invalid "datacontenttype": expected "application/json"');
  }
  if (envelope.data === undefined) {
    errors.push('Missing "data" payload');
  }

  return {
    valid: errors.length === 0,
    ...(errors.length > 0 ? { errors } : {})
  };
}

