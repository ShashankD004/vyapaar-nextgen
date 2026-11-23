/**
 * Indian Localization Utilities
 * Formatting and compliance for Indian phone numbers, currency, dates, and quiet hours.
 */

/**
 * Validates and normalizes phone numbers to Indian E.164 format (+91XXXXXXXXXX)
 * Accepts 10-digit mobile numbers starting with 6, 7, 8, or 9
 */
export function formatIndianPhoneNumber(rawPhone) {
  if (!rawPhone || typeof rawPhone !== 'string') return null;

  // Strip spaces, dashes, parentheses
  const cleaned = rawPhone.replace(/[\s\-()]/g, '');

  // Case 1: Starts with +91 and 10 digits
  if (/^\+91[6-9]\d{9}$/.test(cleaned)) {
    return cleaned;
  }

  // Case 2: Starts with 91 (without +) and 10 digits
  if (/^91[6-9]\d{9}$/.test(cleaned)) {
    return `+${cleaned}`;
  }

  // Case 3: Starts with 0 and 10 digits
  if (/^0[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned.slice(1)}`;
  }

  // Case 4: Pure 10 digits
  if (/^[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }

  return null;
}

/**
 * Checks whether an Indian phone number is valid
 */
export function isValidIndianPhoneNumber(phone) {
  return formatIndianPhoneNumber(phone) !== null;
}

/**
 * Formats monetary amounts with Indian rupee symbol and lakh/crore grouping
 */
export function formatIndianCurrency(amount, currency = 'INR') {
  const num = Number(amount);
  if (Number.isNaN(num)) return `${currency} 0.00`;

  if (currency.toUpperCase() === 'INR') {
    // Format using Indian Numbering System (Lakhs, Crores)
    const formatted = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(num);
    return formatted;
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num);
}

/**
 * Formats UTC dates into DD/MM/YYYY format in Indian Standard Time (IST / Asia/Kolkata)
 */
export function formatIndianDate(date, timezone = 'Asia/Kolkata') {
  if (!date) return '';
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';

  return new Intl.DateTimeFormat('en-IN', {
    timeZone: timezone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(d);
}

/**
 * Formats date and time in IST (DD/MM/YYYY, hh:mm A)
 */
export function formatIndianDateTime(date, timezone = 'Asia/Kolkata') {
  if (!date) return '';
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';

  return new Intl.DateTimeFormat('en-IN', {
    timeZone: timezone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).format(d);
}

/**
 * Checks whether the target time falls within quiet hours (e.g. 21:00 to 08:00 IST)
 * TRAI TCCCPR regulations stipulate promotional/commercial messages should not be sent 9PM-8AM.
 */
export function isQuietHours(date = new Date(), timezone = 'Asia/Kolkata', startHour = 21, endHour = 8) {
  const d = date instanceof Date ? date : new Date(date);
  const hourStr = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hour: 'numeric',
    hourCycle: 'h23'
  }).format(d);

  const hour = parseInt(hourStr, 10);

  // If startHour > endHour (e.g. 21 to 8), quiet hours span midnight:
  if (startHour > endHour) {
    return hour >= startHour || hour < endHour;
  }

  return hour >= startHour && hour < endHour;
}

/**
 * HTML entities escaper preventing XSS/HTML injection in rendered emails and templates
 */
export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
