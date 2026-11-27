const ALLOWED_OPS = new Set(['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'contains', 'exists', 'and', 'or']);

function getPathValue(obj, path) {
  if (!path || typeof path !== 'string') return undefined;
  return path.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj);
}

function toScaledBigInt(value, scale = 6) {
  const str = String(value).trim();
  if (!/^-?\d+(\.\d+)?$/.test(str)) return null;
  const neg = str.startsWith('-');
  const unsigned = neg ? str.slice(1) : str;
  const [intPart, fracPart = ''] = unsigned.split('.');
  const paddedFrac = (fracPart + '0'.repeat(scale)).slice(0, scale);
  const bi = BigInt(`${intPart}${paddedFrac}`);
  return neg ? -bi : bi;
}

function tryCompareNumeric(left, right) {
  const a = toScaledBigInt(left, 6);
  const b = toScaledBigInt(right, 6);
  if (a === null || b === null) return null;
  if (a > b) return 1;
  if (a < b) return -1;
  return 0;
}

export function validateConditionTree(node) {
  if (!node || typeof node !== 'object') return true;
  if (!ALLOWED_OPS.has(node.op)) {
    throw new Error(`Unsupported condition operator: ${String(node.op)}`);
  }
  if (node.op === 'and' || node.op === 'or') {
    if (!Array.isArray(node.conditions)) {
      throw new Error(`Operator ${node.op} requires a conditions array`);
    }
    node.conditions.forEach(validateConditionTree);
    return true;
  }
  if (typeof node.field !== 'string' || !/^[a-zA-Z0-9_.]+$/.test(node.field)) {
    throw new Error(`Invalid condition field path: ${String(node.field)}`);
  }
  return true;
}

export function evaluateCondition(node, context = {}) {
  if (!node || typeof node !== 'object' || Object.keys(node).length === 0) {
    return true;
  }
  validateConditionTree(node);

  if (node.op === 'and') {
    return node.conditions.every((child) => evaluateCondition(child, context));
  }
  if (node.op === 'or') {
    return node.conditions.some((child) => evaluateCondition(child, context));
  }

  const actual = getPathValue(context, node.field);
  const expected = node.value;

  switch (node.op) {
    case 'exists':
      return actual !== undefined && actual !== null && actual !== '';
    case 'eq':
      return String(actual) === String(expected);
    case 'neq':
      return String(actual) !== String(expected);
    case 'in':
      return Array.isArray(expected) && expected.map(String).includes(String(actual));
    case 'contains':
      return typeof actual === 'string' && actual.includes(String(expected));
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte': {
      if (actual === undefined || actual === null) return false;
      const cmp = tryCompareNumeric(actual, expected);
      if (cmp === null) return false;
      if (node.op === 'gt') return cmp > 0;
      if (node.op === 'gte') return cmp >= 0;
      if (node.op === 'lt') return cmp < 0;
      return cmp <= 0;
    }
    default:
      return false;
  }
}
