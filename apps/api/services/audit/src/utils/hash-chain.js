import crypto from 'node:crypto';
import { GENESIS_HASH } from '../constants/audit.constants.js';

/**
 * Deterministically serialize any JavaScript value to Canonical JSON (RFC 8785 style)
 * - Keys are sorted recursively in standard lexicographical order.
 * - Whitespace is stripped.
 * - Dates are converted to ISO string.
 * - Undefined and functions are omitted.
 */
export function canonicalizeJson(obj) {
  if (obj === null || obj === undefined) {
    return 'null';
  }

  if (typeof obj === 'number' || typeof obj === 'boolean') {
    return JSON.stringify(obj);
  }

  if (typeof obj === 'string') {
    return JSON.stringify(obj);
  }

  if (obj instanceof Date) {
    return JSON.stringify(obj.toISOString());
  }

  if (Array.isArray(obj)) {
    const elements = obj.map((item) => canonicalizeJson(item));
    return `[${elements.join(',')}]`;
  }

  if (typeof obj === 'object') {
    const sortedKeys = Object.keys(obj).sort();
    const pairs = [];

    for (const key of sortedKeys) {
      const val = obj[key];
      if (val !== undefined && typeof val !== 'function') {
        pairs.push(`${JSON.stringify(key)}:${canonicalizeJson(val)}`);
      }
    }

    return `{${pairs.join(',')}}`;
  }

  return JSON.stringify(obj);
}

/**
 * Computes canonical SHA-256 hash for an audit event chained to previous_integrity_hash.
 */
export function calculateEventHash({
  organization_id,
  sequence_number,
  actor_id,
  actor_type,
  action,
  category,
  resource_type,
  resource_id,
  service_name,
  outcome,
  occurred_at,
  correlation_id,
  reason,
  metadata,
  before_snapshot,
  after_snapshot,
  previous_integrity_hash
}) {
  const normalizedOccurredAt =
    occurred_at instanceof Date
      ? occurred_at.toISOString()
      : typeof occurred_at === 'string'
        ? new Date(occurred_at).toISOString()
        : null;

  const hashPayload = {
    organization_id: String(organization_id),
    sequence_number: Number(sequence_number),
    actor_id: String(actor_id),
    actor_type: String(actor_type || 'user'),
    action: String(action),
    category: String(category || 'general'),
    resource_type: String(resource_type),
    resource_id: resource_id ? String(resource_id) : null,
    service_name: String(service_name || 'audit-service'),
    outcome: String(outcome || 'SUCCESS'),
    occurred_at: normalizedOccurredAt,
    correlation_id: correlation_id ? String(correlation_id) : null,
    reason: reason ? String(reason) : null,
    metadata: metadata || null,
    before_snapshot: before_snapshot || null,
    after_snapshot: after_snapshot || null,
    previous_integrity_hash: String(previous_integrity_hash || GENESIS_HASH)
  };

  const canonicalString = canonicalizeJson(hashPayload);
  return crypto.createHash('sha256').update(canonicalString, 'utf8').digest('hex');
}

/**
 * Verifies that an audit event's integrity_hash matches its content and previous link.
 */
export function verifyEventIntegrity(event) {
  if (!event || !event.integrity_hash) return false;

  const expectedHash = calculateEventHash({
    organization_id: event.organization_id,
    sequence_number: event.sequence_number,
    actor_id: event.actor_id,
    actor_type: event.actor_type,
    action: event.action,
    category: event.category,
    resource_type: event.resource_type,
    resource_id: event.resource_id,
    service_name: event.service_name,
    outcome: event.outcome,
    occurred_at: event.occurred_at,
    correlation_id: event.correlation_id,
    reason: event.reason,
    metadata: event.metadata,
    before_snapshot: event.before_snapshot,
    after_snapshot: event.after_snapshot,
    previous_integrity_hash: event.previous_integrity_hash
  });

  return (
    event.integrity_hash.length === expectedHash.length &&
    crypto.timingSafeEqual(
      Buffer.from(event.integrity_hash, 'hex'),
      Buffer.from(expectedHash, 'hex')
    )
  );
}

/**
 * Verifies a sequential chain of events.
 * Returns { valid: true, count } or { valid: false, error, tamperedEventId, sequenceNumber }
 */
export function verifyEventChain(events, initialPreviousHash = GENESIS_HASH) {
  if (!events || events.length === 0) {
    return { valid: true, count: 0 };
  }

  let expectedPreviousHash = initialPreviousHash;

  for (let i = 0; i < events.length; i++) {
    const current = events[i];

    // Check link to previous hash
    if (current.previous_integrity_hash !== expectedPreviousHash) {
      return {
        valid: false,
        error: 'BROKEN_CHAIN_LINK',
        tamperedEventId: current.id,
        sequenceNumber: current.sequence_number,
        expectedPreviousHash,
        actualPreviousHash: current.previous_integrity_hash
      };
    }

    // Check internal hash calculation
    if (!verifyEventIntegrity(current)) {
      return {
        valid: false,
        error: 'HASH_MISMATCH',
        tamperedEventId: current.id,
        sequenceNumber: current.sequence_number,
        expectedHash: calculateEventHash(current),
        actualHash: current.integrity_hash
      };
    }

    expectedPreviousHash = current.integrity_hash;
  }

  return {
    valid: true,
    count: events.length,
    headEventId: events[events.length - 1].id,
    headHash: events[events.length - 1].integrity_hash
  };
}
