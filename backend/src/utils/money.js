/**
 * Money helpers converting Decimal/number/string values to integer paise
 * before arithmetic to prevent floating-point rounding errors.
 */

/**
 * Convert rupees (Decimal, string, or number) to integer paise.
 * @param {number|string|object} value
 * @returns {number}
 */
export function toPaise(value) {
  if (value === null || value === undefined || value === '') return 0;
  const numeric = typeof value === 'object' && value !== null ? Number(value.toString()) : Number(value);
  if (Number.isNaN(numeric)) return 0;
  return Math.round(numeric * 100);
}

/**
 * Convert integer paise back to rupees rounded to 2 decimal places (string for Decimal safety).
 * @param {number} paise
 * @returns {string}
 */
export function paiseToDecimalString(paise) {
  const safe = Math.round(Number(paise) || 0);
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const rupees = Math.floor(abs / 100);
  const rem = String(abs % 100).padStart(2, '0');
  return `${sign}${rupees}.${rem}`;
}

/**
 * Convert Decimal/string/number to fixed 2-decimal number for JSON responses.
 * @param {number|string|object} value
 * @returns {number}
 */
export function toRupeesNumber(value) {
  return toPaise(value) / 100;
}

/**
 * Format INR currency string for PDFs/reports.
 * @param {number|string|object} value
 * @returns {string}
 */
export function formatINR(value) {
  const num = toRupeesNumber(value);
  return `Rs. ${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
