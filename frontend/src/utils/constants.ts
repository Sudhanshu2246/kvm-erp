import { UserRole } from '@/types';

export const SCHOOL_NAME = 'Kamla Vidya Mandir';
export const SCHOOL_SUBTITLE = 'School Management System';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || '/api/v1';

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
