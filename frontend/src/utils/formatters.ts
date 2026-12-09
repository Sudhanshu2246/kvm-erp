import dayjs from 'dayjs';

export function formatCurrency(value: string | number | null | undefined): string {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return '₹0.00';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDate(
  value: string | Date | null | undefined,
  pattern = 'DD MMM YYYY'
): string {
  if (!value) return '—';
  const parsed = dayjs(value);
  return parsed.isValid() ? parsed.format(pattern) : '—';
}

export function formatDateTime(value: string | Date | null | undefined): string {
  return formatDate(value, 'DD MMM YYYY, hh:mm A');
}

export function formatMonthYear(month: number, year: number): string {
  return dayjs().year(year).month(month - 1).format('MMM YYYY');
}
