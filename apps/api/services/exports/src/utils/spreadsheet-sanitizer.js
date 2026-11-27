/**
 * Prevents CSV & Spreadsheet Formula Injection (CWE-1236).
 * Neutralizes untrusted strings starting with =, +, -, @, tab, or CR,
 * while preserving legitimate numeric values (e.g. "-1250.00", "+18.00").
 */
const PURE_NUMERIC_REGEX = /^[+-]?\d+(?:\.\d+)?$/;

export function sanitizeSpreadsheetValue(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (!str) return '';

  // Preserve legitimate signed/unsigned financial numbers
  if (PURE_NUMERIC_REGEX.test(str.trim())) {
    return str.trim();
  }

  const firstChar = str.charAt(0);
  if (
    firstChar === '=' ||
    firstChar === '+' ||
    firstChar === '-' ||
    firstChar === '@' ||
    firstChar === '\t' ||
    firstChar === '\r'
  ) {
    return `'${str}`;
  }

  return str;
}

export function escapeCsvCell(value) {
  const safe = sanitizeSpreadsheetValue(value);
  if (safe.includes(',') || safe.includes('"') || safe.includes('\n') || safe.includes('\r')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
