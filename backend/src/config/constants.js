export const ROLES = Object.freeze({
  SUPER_ADMIN: 'SUPER_ADMIN',
  MANAGER: 'MANAGER',
  ACCOUNTANT: 'ACCOUNTANT',
  TEACHER: 'TEACHER',
});

export const ALL_ROLES = Object.values(ROLES);

export const STUDENT_STATUS = Object.freeze({
  ACTIVE: 'ACTIVE',
  WITHDRAWN: 'WITHDRAWN',
  PASSED_OUT: 'PASSED_OUT',
});

export const INVOICE_STATUS = Object.freeze({
  PENDING: 'PENDING',
  PARTIAL: 'PARTIAL',
  PAID: 'PAID',
  OVERDUE: 'OVERDUE',
});

export const PAYMENT_MODES = Object.freeze({
  CASH: 'CASH',
  UPI: 'UPI',
  CARD: 'CARD',
  BANK: 'BANK',
  CHEQUE: 'CHEQUE',
});

export const LEAVE_STATUS = Object.freeze({
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  CANCELLED: 'CANCELLED',
});

export const SALARY_STATUS = Object.freeze({
  PENDING: 'PENDING',
  PAID: 'PAID',
});

export const DAYS_OF_WEEK = Object.freeze([
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
]);

export const DEFAULT_PAGE_SIZE = 15;
export const MAX_PAGE_SIZE = 100;

export const BCRYPT_ROUNDS = 12;

export const UPLOAD_LIMITS = Object.freeze({
  IMAGE_MAX_BYTES: 2 * 1024 * 1024, // 2 MB
  DOC_MAX_BYTES: 5 * 1024 * 1024, // 5 MB
});

export const SCHOOL_DEFAULTS = Object.freeze({
  schoolName: 'Kamla Vidya Mandir',
  schoolAddress: 'Sector 14, Vidya Nagar, New Delhi - 110075',
  schoolPhone: '+91-11-2654-8890',
  schoolEmail: 'sudhanshu080704@gmail.com',
  schoolWebsite: 'https://kvm-erp.devs.surf',
  schoolMotto: 'Empowering Education, Building a Better Tomorrow',
  schoolAffiliation: 'Nursery to Class X  •  Recognized Co-Educational School',
  receiptPrefix: 'KVM-R',
  payslipPrefix: 'KVM-P',
  admissionPrefix: 'KVM',
  lateFineEnabled: 'true',
  lateFineType: 'PER_DAY', // PER_DAY | FLAT
  lateFineAmount: '20',
});
