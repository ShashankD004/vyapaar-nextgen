/**
 * Server-Side Deep Redactor
 * Recursively redacts passwords, authentication tokens, API keys, bank credentials,
 * and payment card numbers before persistence or logging.
 */

const SENSITIVE_KEY_PATTERNS = [
  /pass(word)?/i,
  /passwd/i,
  /secret/i,
  /token/i,
  /auth(orization)?/i,
  /cookie/i,
  /jwt/i,
  /api[_-]?key/i,
  /private[_-]?key/i,
  /access[_-]?token/i,
  /refresh[_-]?token/i,
  /pin/i,
  /cvv/i,
  /cvc/i,
  /card[_-]?number/i,
  /credit[_-]?card/i
];

const BEARER_PATTERN = /^Bearer\s+[\w-._~+/]+=*$/i;
const CARD_NUMBER_PATTERN = /\b(?:\d[ -]*?){13,19}\b/;
const PAN_PATTERN = /\b([A-Z]{5})(\d{4})([A-Z]{1})\b/;
const BANK_ACCOUNT_PATTERN = /\b\d{9,18}\b/;

function isSensitiveKey(key) {
  if (typeof key !== 'string') return false;
  return SENSITIVE_KEY_PATTERNS.some((pattern) => pattern.test(key));
}

function redactValue(value, key = '') {
  if (value === null || value === undefined) return value;

  if (typeof value === 'string') {
    // Bearer token value
    if (BEARER_PATTERN.test(value.trim())) {
      return 'Bearer [REDACTED]';
    }

    // Card number pattern
    if (CARD_NUMBER_PATTERN.test(value)) {
      const digits = value.replace(/\D/g, '');
      if (digits.length >= 13 && digits.length <= 19) {
        const last4 = digits.slice(-4);
        return `****-****-****-${last4}`;
      }
    }

    // Indian PAN card masking
    if (PAN_PATTERN.test(value)) {
      return value.replace(PAN_PATTERN, '$1****$3');
    }

    // If the key is sensitive, redact completely
    if (isSensitiveKey(key)) {
      return '[REDACTED]';
    }

    return value;
  }

  if (typeof value === 'number' && isSensitiveKey(key)) {
    return '[REDACTED]';
  }

  return value;
}

/**
 * Deeply redacts sensitive fields in any object or array.
 * Safe against circular references.
 * Pure function: returns a new sanitized copy.
 */
export function deepRedact(input, seen = new WeakSet()) {
  if (input === null || typeof input !== 'object') {
    return redactValue(input);
  }

  if (seen.has(input)) {
    return '[CIRCULAR]';
  }

  seen.add(input);

  if (input instanceof Date) {
    return new Date(input.getTime());
  }

  if (Array.isArray(input)) {
    return input.map((item) => deepRedact(item, seen));
  }

  const result = {};
  for (const [key, val] of Object.entries(input)) {
    if (val !== null && typeof val === 'object') {
      result[key] = deepRedact(val, seen);
    } else {
      result[key] = redactValue(val, key);
    }
  }

  return result;
}
