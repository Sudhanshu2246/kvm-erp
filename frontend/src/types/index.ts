export const UserRole = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  MANAGER: 'MANAGER',
  ACCOUNTANT: 'ACCOUNTANT',
  TEACHER: 'TEACHER',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const Gender = {
  MALE: 'MALE',
  FEMALE: 'FEMALE',
  OTHER: 'OTHER',
} as const;

export type Gender = (typeof Gender)[keyof typeof Gender];

export const StudentStatus = {
  ACTIVE: 'ACTIVE',
  WITHDRAWN: 'WITHDRAWN',
  PASSED_OUT: 'PASSED_OUT',
} as const;

export type StudentStatus = (typeof StudentStatus)[keyof typeof StudentStatus];

export const InvoiceStatus = {
  PENDING: 'PENDING',
  PARTIAL: 'PARTIAL',
  PAID: 'PAID',
  OVERDUE: 'OVERDUE',
} as const;

export type InvoiceStatus = (typeof InvoiceStatus)[keyof typeof InvoiceStatus];

export const PaymentMode = {
  CASH: 'CASH',
  UPI: 'UPI',
  CARD: 'CARD',
  BANK: 'BANK',
  CHEQUE: 'CHEQUE',
} as const;

export type PaymentMode = (typeof PaymentMode)[keyof typeof PaymentMode];

export const LeaveStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  CANCELLED: 'CANCELLED',
} as const;

export type LeaveStatus = (typeof LeaveStatus)[keyof typeof LeaveStatus];

export const SalaryStatus = {
  PENDING: 'PENDING',
  PAID: 'PAID',
} as const;

export type SalaryStatus = (typeof SalaryStatus)[keyof typeof SalaryStatus];

export const DayOfWeek = {
  MONDAY: 'MONDAY',
  TUESDAY: 'TUESDAY',
  WEDNESDAY: 'WEDNESDAY',
  THURSDAY: 'THURSDAY',
  FRIDAY: 'FRIDAY',
  SATURDAY: 'SATURDAY',
} as const;

export type DayOfWeek = (typeof DayOfWeek)[keyof typeof DayOfWeek];

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message: string;
  meta: PaginationMeta | null;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  teacherId: string | null;
  employeeId: string | null;
}

export interface AcademicYear {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export interface SectionItem {
  id: string;
  name: string;
  classId: string;
  _count?: { students: number };
}

export interface ClassItem {
  id: string;
  name: string;
  displayOrder: number;
  sections: SectionItem[];
  _count?: { students: number };
}

export interface SubjectItem {
  id: string;
  name: string;
  code: string;
}

export interface StudentDocument {
  id: string;
  type: string;
  fileName: string;
  fileUrl: string;
  createdAt: string;
}

export interface Student {
  id: string;
  admissionNo: string;
  name: string;
  dob: string;
  gender: Gender;
  photoUrl: string | null;
  classId: string;
  sectionId: string;
  rollNumber: string | null;
  admissionDate: string;
  fatherName: string;
  motherName: string;
  guardianPhone: string;
  altPhone: string | null;
  address: string;
  previousSchool: string | null;
  medicalNotes: string | null;
  status: StudentStatus;
  class?: { id: string; name: string };
  section?: { id: string; name: string };
  documents?: StudentDocument[];
  feeInvoices?: FeeInvoice[];
  feePayments?: FeePayment[];
  feeSummary?: {
    totalBilled: number;
    totalPaid: number;
    pendingDue: number;
  };
}

export interface FeeHead {
  id: string;
  name: string;
  description: string | null;
}

export interface FeeStructure {
  id: string;
  academicYearId: string;
  classId: string;
  feeHeadId: string;
  amount: string | number;
  frequency: 'MONTHLY' | 'QUARTERLY' | 'HALF_YEARLY' | 'YEARLY' | 'ONE_TIME';
  dueDay: number;
  academicYear?: { id: string; name: string };
  class?: { id: string; name: string };
  feeHead?: { id: string; name: string };
}

export interface FeeInvoiceItem {
  id: string;
  feeHeadId: string;
  amount: string | number;
  feeHead?: { id: string; name: string };
}

export interface FeeInvoice {
  id: string;
  studentId: string;
  academicYearId: string;
  periodLabel: string;
  month: number | null;
  year: number | null;
  totalAmount: string | number;
  discount: string | number;
  fine: string | number;
  paidAmount: string | number;
  suggestedFine?: number;
  status: InvoiceStatus;
  dueDate: string;
  student?: {
    id: string;
    admissionNo: string;
    name: string;
    guardianPhone: string;
    class?: { id: string; name: string };
    section?: { id: string; name: string };
  };
  academicYear?: { id: string; name: string };
  items?: FeeInvoiceItem[];
}

export interface FeePayment {
  id: string;
  receiptNo: string;
  invoiceId: string;
  studentId: string;
  amount: string | number;
  mode: PaymentMode;
  reference: string | null;
  paidOn: string;
  isCancelled: boolean;
  cancelReason: string | null;
  student?: {
    id: string;
    name: string;
    admissionNo: string;
    class?: { name: string };
    section?: { name: string };
  };
  invoice?: { id: string; periodLabel: string };
  collectedBy?: { id: string; name: string };
  cancelledBy?: { id: string; name: string } | null;
}

export interface Teacher {
  id: string;
  employeeId: string;
  userId: string | null;
  name: string;
  photoUrl: string | null;
  phone: string;
  email: string | null;
  address: string;
  qualification: string;
  designation: string;
  joiningDate: string;
  bankName: string | null;
  accountNo: string | null;
  ifsc: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'RESIGNED';
  user?: { id: string; email: string; isActive: boolean } | null;
  subjects?: Array<{ id: string; subjectId: string; subject: SubjectItem }>;
  assignments?: Array<{
    id: string;
    classId: string;
    sectionId: string;
    subjectId: string;
    class: { id: string; name: string };
    section: { id: string; name: string };
    subject: SubjectItem;
  }>;
  salaryStructures?: SalaryStructure[];
  salaryPayments?: SalaryPayment[];
  leaveBalances?: Array<{
    id: string;
    year: number;
    used: number;
    leaveType: LeaveType;
  }>;
}

export interface SalaryStructure {
  id: string;
  teacherId: string;
  basic: string | number;
  allowances: string | number;
  deductions: string | number;
  effectiveFrom: string;
  teacher?: {
    id: string;
    employeeId: string;
    name: string;
    designation: string;
  };
}

export interface SalaryPayment {
  id: string;
  teacherId: string;
  month: number;
  year: number;
  gross: string | number;
  deductions: string | number;
  leaveDeduction: string | number;
  net: string | number;
  paidOn: string | null;
  mode: PaymentMode | null;
  reference: string | null;
  status: SalaryStatus;
  payslipNo: string;
  teacher?: {
    id: string;
    employeeId: string;
    name: string;
    designation: string;
  };
}

export interface Period {
  id: string;
  name: string;
  order: number;
  startTime: string;
  endTime: string;
  isBreak: boolean;
}

export interface TimetableEntry {
  id: string;
  academicYearId: string;
  classId: string;
  sectionId: string;
  dayOfWeek: DayOfWeek;
  periodId: string;
  subjectId: string;
  teacherId: string;
  room: string | null;
  class?: { id: string; name: string };
  section?: { id: string; name: string };
  period?: Period;
  subject?: SubjectItem;
  teacher?: { id: string; name: string; employeeId: string };
}

export interface LeaveType {
  id: string;
  name: string;
  yearlyQuota: number;
  isPaid: boolean;
  isUnlimited: boolean;
}

export interface LeaveBalanceItem {
  leaveTypeId: string;
  leaveTypeName: string;
  isPaid: boolean;
  isUnlimited: boolean;
  year: number;
  yearlyQuota: number;
  used: number;
  remaining: number | null;
}

export interface LeaveRequest {
  id: string;
  teacherId: string;
  leaveTypeId: string;
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  attachmentUrl: string | null;
  status: LeaveStatus;
  remarks: string | null;
  createdAt: string;
  teacher?: { id: string; name: string; employeeId: string; designation?: string };
  leaveType?: LeaveType;
  reviewedBy?: { id: string; name: string } | null;
}

export interface SchoolEvent {
  id: string;
  title: string;
  description: string | null;
  date: string;
  startTime: string | null;
  endTime: string | null;
  type: 'HOLIDAY' | 'EXAM' | 'CULTURAL' | 'SPORTS' | 'MEETING' | 'OTHER';
  audience: UserRole[];
}

export interface SchoolNotice {
  id: string;
  title: string;
  body: string;
  audienceRoles: UserRole[];
  createdAt: string;
  postedBy?: { id: string; name: string; role: UserRole };
}

export interface Expense {
  id: string;
  category: string;
  amount: string | number;
  date: string;
  description: string | null;
  paidMode: PaymentMode;
  reference: string | null;
  createdBy?: { id: string; name: string };
}

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  teacher?: { id: string; employeeId: string; designation: string } | null;
}

export interface AuditLog {
  id: string;
  userId: string | null;
  action: string;
  entity: string;
  entityId: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  ip: string | null;
  createdAt: string;
  user?: { id: string; name: string; email: string; role: UserRole } | null;
}

export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type TaskCategory =
  | 'GENERAL'
  | 'CALL'
  | 'EMAIL'
  | 'MEETING'
  | 'FOLLOW_UP'
  | 'ADMIN';

export interface TaskItem {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  category: TaskCategory;
  priority: TaskPriority;
  dueDate: string;
  dueTime: string | null;
  isCompleted: boolean;
  completedAt: string | null;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
}

export interface TaskSummary {
  open: number;
  completed: number;
  overdue: number;
  thisWeek: number;
  todayTotal: number;
  todayCompleted: number;
  byCategory: Array<{
    category: TaskCategory;
    open: number;
    done: number;
  }>;
}

export interface StaffTaskUserSummary {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  pendingCount: number;
  completedCount: number;
  overdueCount: number;
  totalCount: number;
}
