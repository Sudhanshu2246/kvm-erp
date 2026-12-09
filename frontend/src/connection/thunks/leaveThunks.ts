import { createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '@/connection/apiClient';
import type {
  ApiEnvelope,
  LeaveBalanceItem,
  LeaveRequest,
  LeaveType,
  PaginationMeta,
} from '@/types';
import { extractErrorMessage } from '@/utils/helpers';

export const fetchLeaveTypesThunk = createAsyncThunk<
  LeaveType[],
  void,
  { rejectValue: string }
>('leave/fetchTypes', async (_, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<LeaveType[]>>('/leaves/types');
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchLeaveBalancesThunk = createAsyncThunk<
  LeaveBalanceItem[],
  { teacherId?: string; year?: number } | undefined,
  { rejectValue: string }
>('leave/fetchBalances', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<LeaveBalanceItem[]>>(
      '/leaves/balances',
      { params }
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchLeaveRequestsThunk = createAsyncThunk<
  { items: LeaveRequest[]; meta: PaginationMeta | null },
  { page?: number; status?: string; teacherId?: string } | undefined,
  { rejectValue: string }
>('leave/fetchRequests', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<LeaveRequest[]>>('/leaves', {
      params,
    });
    return { items: res.data.data, meta: res.data.meta };
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const createLeaveRequestThunk = createAsyncThunk<
  LeaveRequest,
  FormData,
  { rejectValue: string }
>('leave/createRequest', async (formData, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<LeaveRequest>>('/leaves', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const reviewLeaveRequestThunk = createAsyncThunk<
  {
    request: LeaveRequest;
    substituteSuggestions: Array<{
      timetableEntryId: string;
      dayOfWeek: string;
      period: { name: string };
      class: { name: string };
      section: { name: string };
      subject: { name: string };
      freeTeachers: Array<{ id: string; name: string; employeeId: string }>;
    }>;
  },
  { id: string; status: 'APPROVED' | 'REJECTED'; remarks?: string },
  { rejectValue: string }
>('leave/reviewRequest', async ({ id, ...body }, { rejectWithValue }) => {
  try {
    const res = await apiClient.patch<
      ApiEnvelope<{
        request: LeaveRequest;
        substituteSuggestions: Array<{
          timetableEntryId: string;
          dayOfWeek: string;
          period: { name: string };
          class: { name: string };
          section: { name: string };
          subject: { name: string };
          freeTeachers: Array<{ id: string; name: string; employeeId: string }>;
        }>;
      }>
    >(`/leaves/${id}/review`, body);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const cancelLeaveRequestThunk = createAsyncThunk<
  LeaveRequest,
  string,
  { rejectValue: string }
>('leave/cancelRequest', async (id, { rejectWithValue }) => {
  try {
    const res = await apiClient.patch<ApiEnvelope<LeaveRequest>>(
      `/leaves/${id}/cancel`
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchLeaveCalendarThunk = createAsyncThunk<
  LeaveRequest[],
  { month: number; year: number },
  { rejectValue: string }
>('leave/fetchCalendar', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<LeaveRequest[]>>('/leaves/calendar', {
      params,
    });
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});
