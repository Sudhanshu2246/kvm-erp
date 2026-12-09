import { createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '@/connection/apiClient';
import type {
  ApiEnvelope,
  PaginationMeta,
  SalaryPayment,
  SalaryStructure,
} from '@/types';
import { extractErrorMessage } from '@/utils/helpers';

export const fetchSalaryStructuresThunk = createAsyncThunk<
  SalaryStructure[],
  { teacherId?: string } | undefined,
  { rejectValue: string }
>('salary/fetchStructures', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<SalaryStructure[]>>(
      '/salary/structures',
      { params }
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const createSalaryStructureThunk = createAsyncThunk<
  SalaryStructure,
  { teacherId: string; basic: number; allowances?: number; deductions?: number },
  { rejectValue: string }
>('salary/createStructure', async (payload, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<SalaryStructure>>(
      '/salary/structures',
      payload
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const generatePayrollThunk = createAsyncThunk<
  { createdCount: number; skippedCount: number },
  { month: number; year: number; deductUnpaidLeave?: boolean },
  { rejectValue: string }
>('salary/generatePayroll', async (payload, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<
      ApiEnvelope<{ createdCount: number; skippedCount: number }>
    >('/salary/generate', payload);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchSalaryPaymentsThunk = createAsyncThunk<
  { items: SalaryPayment[]; meta: PaginationMeta | null },
  { page?: number; month?: number; year?: number; status?: string; search?: string } | undefined,
  { rejectValue: string }
>('salary/fetchPayments', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<SalaryPayment[]>>('/salary/payments', {
      params,
    });
    return { items: res.data.data, meta: res.data.meta };
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchMyPayslipsThunk = createAsyncThunk<
  { items: SalaryPayment[]; meta: PaginationMeta | null },
  { page?: number } | undefined,
  { rejectValue: string }
>('salary/fetchMyPayslips', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<SalaryPayment[]>>(
      '/salary/my-payslips',
      { params }
    );
    return { items: res.data.data, meta: res.data.meta };
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const markSalaryPaidThunk = createAsyncThunk<
  SalaryPayment,
  { id: string; mode: string; reference?: string },
  { rejectValue: string }
>('salary/markPaid', async ({ id, ...body }, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<SalaryPayment>>(
      `/salary/payments/${id}/pay`,
      body
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const downloadPayslipPdfThunk = createAsyncThunk<
  void,
  string,
  { rejectValue: string }
>('salary/downloadPayslip', async (id, { rejectWithValue }) => {
  try {
    const res = await apiClient.get(`/salary/payments/${id}/payslip`, {
      responseType: 'blob',
    });
    const url = URL.createObjectURL(res.data);
    window.open(url, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});
