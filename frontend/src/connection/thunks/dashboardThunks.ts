import { createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '@/connection/apiClient';
import type {
  ApiEnvelope,
  FeePayment,
  LeaveBalanceItem,
  LeaveRequest,
  SalaryPayment,
  SchoolEvent,
  SchoolNotice,
  Teacher,
  TimetableEntry,
} from '@/types';
import { extractErrorMessage } from '@/utils/helpers';

export interface AdminDashboardData {
  stats: {
    totalStudents: number;
    totalTeachers: number;
    teachersOnLeaveToday: number;
    feesToday: number;
    feesThisMonth: number;
    feesThisYear: number;
    pendingDues: number;
    salaryPaidThisMonth: number;
  };
  monthlyCollection: Array<{ month: number; label: string; amount: number }>;
  classWiseStudents: Array<{ classId: string; name: string; students: number }>;
  upcomingEvents: SchoolEvent[];
  pendingLeaveRequests: LeaveRequest[];
}

export interface AccountantDashboardData {
  stats: {
    feesToday: number;
    feesThisMonth: number;
    feesThisYear: number;
    pendingDues: number;
    expensesThisMonth: number;
    salaryPayable: number;
  };
  monthlyChart: Array<{ label: string; collection: number; expense: number }>;
  recentPayments: FeePayment[];
}

export interface TeacherDashboardData {
  teacher: Teacher;
  todayDay: string;
  todaySchedule: TimetableEntry[];
  leaveBalances: LeaveBalanceItem[];
  upcomingEvents: SchoolEvent[];
  recentNotices: SchoolNotice[];
  recentPayslips: SalaryPayment[];
}

export const fetchAdminDashboardThunk = createAsyncThunk<
  AdminDashboardData,
  void,
  { rejectValue: string }
>('dashboard/fetchAdmin', async (_, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<AdminDashboardData>>(
      '/dashboard/admin'
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchAccountantDashboardThunk = createAsyncThunk<
  AccountantDashboardData,
  void,
  { rejectValue: string }
>('dashboard/fetchAccountant', async (_, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<AccountantDashboardData>>(
      '/dashboard/accountant'
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchTeacherDashboardThunk = createAsyncThunk<
  TeacherDashboardData,
  void,
  { rejectValue: string }
>('dashboard/fetchTeacher', async (_, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<TeacherDashboardData>>(
      '/dashboard/teacher'
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});
