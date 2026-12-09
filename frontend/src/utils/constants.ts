import { UserRole } from '@/types';

export const SCHOOL_NAME = 'Kamla Vidya Mandir';
export const SCHOOL_SUBTITLE = 'School Management System';

const rawViteEnv = (
  import.meta.env.VITE_ENV || (import.meta.env.PROD ? 'prod' : 'local')
)
  .trim()
  .toLowerCase();

export const APP_ENV: 'local' | 'prod' =
  rawViteEnv === 'prod' ? 'prod' : 'local';

const LOCAL_BACKEND_ORIGIN = (
  import.meta.env.VITE_LOCAL_BACKEND_URL || 'http://localhost:5050'
).replace(/\/+$/, '');

const PROD_BACKEND_ORIGIN = (
  import.meta.env.VITE_PROD_BACKEND_URL || 'https://kvm-erp-1vwh.onrender.com'
).replace(/\/+$/, '');

export const BACKEND_ORIGIN =
  APP_ENV === 'prod' ? PROD_BACKEND_ORIGIN : LOCAL_BACKEND_ORIGIN;

export const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? '/api/v1' : `${BACKEND_ORIGIN}/api/v1`);

export function resolveMediaUrl(pathOrUrl?: string | null): string | undefined {
  if (!pathOrUrl) return undefined;
  if (/^https?:\/\//i.test(pathOrUrl) || pathOrUrl.startsWith('data:')) {
    return pathOrUrl;
  }
  if (import.meta.env.DEV) return pathOrUrl;
  const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${BACKEND_ORIGIN}${normalized}`;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  MANAGER: 'Manager',
  ACCOUNTANT: 'Accountant',
  TEACHER: 'Teacher',
};

export const ROLE_HOME_ROUTE: Record<UserRole, string> = {
  SUPER_ADMIN: '/dashboard',
  MANAGER: '/dashboard',
  ACCOUNTANT: '/accounts/dashboard',
  TEACHER: '/teacher/dashboard',
};

export const DAYS_LIST = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
] as const;

export const PAYMENT_MODE_OPTIONS = [
  { value: 'CASH', label: 'Cash' },
  { value: 'UPI', label: 'UPI' },
  { value: 'CARD', label: 'Card' },
  { value: 'BANK', label: 'Bank Transfer' },
  { value: 'CHEQUE', label: 'Cheque' },
];

export const MONTH_OPTIONS = [
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];
