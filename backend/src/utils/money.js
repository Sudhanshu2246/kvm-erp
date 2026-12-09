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

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function twoDigitsToWords(n) {
  if (n < 20) return ONES[n];
  const ten = Math.floor(n / 10);
  const one = n % 10;
  return one ? `${TENS[ten]} ${ONES[one]}` : TENS[ten];
}

function intToIndianWords(num) {
  if (num === 0) return 'Zero';
  const parts = [];
  const crore = Math.floor(num / 10000000);
  let rem = num % 10000000;
  const lakh = Math.floor(rem / 100000);
  rem %= 100000;
  const thousand = Math.floor(rem / 1000);
  rem %= 1000;
  const hundred = Math.floor(rem / 100);
  const lastTwo = rem % 100;

  if (crore) parts.push(`${intToIndianWords(crore)} Crore`);
  if (lakh) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (hundred) parts.push(`${ONES[hundred]} Hundred`);
  if (lastTwo) parts.push(twoDigitsToWords(lastTwo));
  return parts.join(' ');
}

/**
 * Convert an INR amount to Indian English words for receipts/payslips.
 * @param {number|string|object} value
 * @returns {string}
 */
export function amountToIndianWords(value) {
  const totalPaise = Math.max(0, toPaise(value));
  const rupees = Math.floor(totalPaise / 100);
  const paise = totalPaise % 100;
  const rupeeText = `${intToIndianWords(rupees)} Rupee${rupees === 1 ? '' : 's'}`;
  if (paise > 0) {
    return `${rupeeText} and ${twoDigitsToWords(paise)} Paise Only`;
  }
  return `${rupeeText} Only`;
}
