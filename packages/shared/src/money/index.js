/**
 * Exact Fixed-Point Decimal & Financial Arithmetic Utilities (@vyapaar/shared)
 * Uses pure BigInt integer arithmetic to eliminate IEEE-754 floating-point errors.
 */

const DECIMAL_REGEX = /^(-)?(\d+)(?:\.(\d+))?$/;

export function toScaledBigInt(input) {
  if (input === null || input === undefined) {
    throw new Error('Decimal value cannot be null or undefined');
  }
  const str = typeof input === 'number' ? input.toString() : String(input).trim();
  if (!str || str === '-' || str.toLowerCase() === 'nan' || !Number.isFinite(Number(str))) {
    throw new Error(`Invalid decimal value: "${input}"`);
  }
  const match = str.match(DECIMAL_REGEX);
  if (!match) {
    throw new Error(`Unsupported decimal format: "${input}"`);
  }
  const sign = match[1] ? -1n : 1n;
  const intPart = match[2];
  const fracPart = match[3] || '';
  const scale = fracPart.length;
  const coeff = sign * BigInt(`${intPart}${fracPart}`);
  return { coeff, scale };
}

export function fromScaledBigInt(coeff, scale) {
  const negative = coeff < 0n;
  const abs = negative ? -coeff : coeff;
  const raw = abs.toString().padStart(scale + 1, '0');
  const intPart = scale > 0 ? raw.slice(0, raw.length - scale) : raw;
  const fracPart = scale > 0 ? raw.slice(raw.length - scale) : '';
  const prefix = negative && abs !== 0n ? '-' : '';
  return scale > 0 ? `${prefix}${intPart}.${fracPart}` : `${prefix}${intPart}`;
}

function alignScales(a, b) {
  const pa = toScaledBigInt(a);
  const pb = toScaledBigInt(b);
  const maxScale = Math.max(pa.scale, pb.scale);
  const coeffA = pa.coeff * 10n ** BigInt(maxScale - pa.scale);
  const coeffB = pb.coeff * 10n ** BigInt(maxScale - pb.scale);
  return { coeffA, coeffB, scale: maxScale };
}

export function roundHalfUp(value, targetScale = 2) {
  const { coeff, scale } = toScaledBigInt(value);
  if (scale <= targetScale) {
    const scaled = coeff * 10n ** BigInt(targetScale - scale);
    return fromScaledBigInt(scaled, targetScale);
  }
  const diff = scale - targetScale;
  const divisor = 10n ** BigInt(diff);
  const negative = coeff < 0n;
  const abs = negative ? -coeff : coeff;
  const quotient = abs / divisor;
  const remainder = abs % divisor;
  const roundedAbs = remainder * 2n >= divisor ? quotient + 1n : quotient;
  const signed = negative ? -roundedAbs : roundedAbs;
  return fromScaledBigInt(signed, targetScale);
}

export function addDecimal(a, b) {
  const { coeffA, coeffB, scale } = alignScales(a, b);
  return fromScaledBigInt(coeffA + coeffB, scale);
}

export function subDecimal(a, b) {
  const { coeffA, coeffB, scale } = alignScales(a, b);
  return fromScaledBigInt(coeffA - coeffB, scale);
}

export function mulDecimal(a, b) {
  const pa = toScaledBigInt(a);
  const pb = toScaledBigInt(b);
  return fromScaledBigInt(pa.coeff * pb.coeff, pa.scale + pb.scale);
}

export function divDecimal(a, b, targetScale = 6) {
  const pa = toScaledBigInt(a);
  const pb = toScaledBigInt(b);
  if (pb.coeff === 0n) {
    throw new Error('Division by zero in decimal arithmetic');
  }
  const shift = targetScale + pb.scale - pa.scale;
  let num = pa.coeff;
  let den = pb.coeff;
  if (shift >= 0) {
    num *= 10n ** BigInt(shift);
  } else {
    den *= 10n ** BigInt(-shift);
  }
  const negative = (num < 0n) !== (den < 0n);
  const absNum = num < 0n ? -num : num;
  const absDen = den < 0n ? -den : den;
  const quotient = absNum / absDen;
  const remainder = absNum % absDen;
  const rounded = remainder * 2n >= absDen ? quotient + 1n : quotient;
  return fromScaledBigInt(negative && rounded !== 0n ? -rounded : rounded, targetScale);
}

export function pctOf(amount, percent) {
  // Returns exact full-precision intermediate product: amount * percent / 100
  const prod = mulDecimal(amount, percent);
  const { coeff, scale } = toScaledBigInt(prod);
  return fromScaledBigInt(coeff, scale + 2);
}

export function compareDecimal(a, b) {
  const { coeffA, coeffB } = alignScales(a, b);
  if (coeffA < coeffB) return -1;
  if (coeffA > coeffB) return 1;
  return 0;
}

export function sumDecimals(values, targetScale = 2) {
  let acc = '0';
  for (const val of values) {
    if (val !== null && val !== undefined && val !== '') {
      acc = addDecimal(acc, val);
    }
  }
  return roundHalfUp(acc, targetScale);
}

export function formatMoney(value, scale = 2) {
  return roundHalfUp(value ?? '0', scale);
}

export function addMoney(a, b, scale = 2) {
  return roundHalfUp(addDecimal(a ?? '0', b ?? '0'), scale);
}

export function subMoney(a, b, scale = 2) {
  return roundHalfUp(subDecimal(a ?? '0', b ?? '0'), scale);
}

const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'VND', 'CLP', 'ISK', 'TWD']);
const THREE_DECIMAL_CURRENCIES = new Set(['KWD', 'BHD', 'OMR', 'JOD', 'TND']);

/**
 * Returns ISO-4217 minor-unit decimal precision for a given currency code.
 */
export function getCurrencyPrecision(currency = 'INR') {
  const code = String(currency || 'INR').trim().toUpperCase();
  if (ZERO_DECIMAL_CURRENCIES.has(code)) return 0;
  if (THREE_DECIMAL_CURRENCIES.has(code)) return 3;
  return 2;
}
