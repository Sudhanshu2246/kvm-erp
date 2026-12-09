import { createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '@/connection/apiClient';
import type {
  ApiEnvelope,
  FeeHead,
  FeeInvoice,
  FeePayment,
  FeeStructure,
  PaginationMeta,
} from '@/types';
import { extractErrorMessage } from '@/utils/helpers';

export interface DefaulterItem {
  student: {
    id: string;
    admissionNo: string;
    name: string;
    guardianPhone: string;
    class?: { id: string; name: string };
    section?: { id: string; name: string };
  };
  pendingDue: number;
  overdueCount: number;
  pendingInvoices: number;
  oldestDueDate: string;
}

export interface FeeReportData {
  year: number;
  totals: { today: number; thisMonth: number; thisYear: number };
  byMonth: Array<{ month: number; label: string; amount: number }>;
  byMode: Array<{ mode: string; amount: number }>;
  byClass: Array<{ classId: string; className: string; amount: number }>;
}

export const fetchFeeHeadsThunk = createAsyncThunk<
  FeeHead[],
  void,
  { rejectValue: string }
>('fee/fetchHeads', async (_, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<FeeHead[]>>('/fees/heads');
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const createFeeHeadThunk = createAsyncThunk<
  FeeHead,
  { name: string; description?: string },
  { rejectValue: string }
>('fee/createHead', async (payload, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<FeeHead>>('/fees/heads', payload);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const deleteFeeHeadThunk = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>('fee/deleteHead', async (id, { rejectWithValue }) => {
  try {
    await apiClient.delete(`/fees/heads/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchFeeStructuresThunk = createAsyncThunk<
  FeeStructure[],
  { academicYearId?: string; classId?: string } | undefined,
  { rejectValue: string }
>('fee/fetchStructures', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<FeeStructure[]>>('/fees/structures', {
      params,
    });
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const upsertFeeStructureThunk = createAsyncThunk<
  FeeStructure,
  {
    academicYearId: string;
    classId: string;
    feeHeadId: string;
    amount: number;
    frequency?: string;
    dueDay?: number;
  },
  { rejectValue: string }
>('fee/upsertStructure', async (payload, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<FeeStructure>>(
      '/fees/structures',
      payload
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const generateInvoicesThunk = createAsyncThunk<
  { createdCount: number; skippedCount: number },
  {
    academicYearId: string;
    classId?: string;
    studentId?: string;
    month: number;
    year: number;
    periodLabel: string;
  },
  { rejectValue: string }
>('fee/generateInvoices', async (payload, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<
      ApiEnvelope<{ createdCount: number; skippedCount: number }>
    >('/fees/invoices/generate', payload);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchInvoicesThunk = createAsyncThunk<
  { items: FeeInvoice[]; meta: PaginationMeta | null },
  {
    page?: number;
    limit?: number;
    studentId?: string;
    classId?: string;
    status?: string;
    search?: string;
  } | undefined,
  { rejectValue: string }
>('fee/fetchInvoices', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<FeeInvoice[]>>('/fees/invoices', {
      params,
    });
    return { items: res.data.data, meta: res.data.meta };
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const collectPaymentThunk = createAsyncThunk<
  FeePayment,
  {
    invoiceId?: string;
    studentId: string;
    amount: number;
    discount?: number;
    fine?: number;
    mode: string;
    reference?: string;
    periodLabel?: string;
    items?: Array<{ feeHeadId: string; amount: number }>;
  },
  { rejectValue: string }
>('fee/collectPayment', async (payload, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<FeePayment>>(
      '/fees/payments',
      payload
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const cancelPaymentThunk = createAsyncThunk<
  FeePayment,
  { id: string; cancelReason: string },
  { rejectValue: string }
>('fee/cancelPayment', async ({ id, cancelReason }, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<FeePayment>>(
      `/fees/payments/${id}/cancel`,
      { cancelReason }
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchPaymentsThunk = createAsyncThunk<
  { items: FeePayment[]; meta: PaginationMeta | null },
  { page?: number; limit?: number; search?: string; mode?: string } | undefined,
  { rejectValue: string }
>('fee/fetchPayments', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<FeePayment[]>>('/fees/payments', {
      params,
    });
    return { items: res.data.data, meta: res.data.meta };
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const downloadReceiptPdfThunk = createAsyncThunk<
  void,
  { id: string; receiptNo: string },
  { rejectValue: string }
>('fee/downloadReceipt', async ({ id, receiptNo }, { rejectWithValue }) => {
  try {
    const res = await apiClient.get(`/fees/payments/${id}/receipt`, {
      responseType: 'blob',
    });
    const url = URL.createObjectURL(res.data);
    window.open(url, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(url), 15000);
    void receiptNo;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchDefaultersThunk = createAsyncThunk<
  { items: DefaulterItem[]; meta: PaginationMeta | null },
  { page?: number; limit?: number; search?: string; classId?: string } | undefined,
  { rejectValue: string }
>('fee/fetchDefaulters', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<DefaulterItem[]>>('/fees/defaulters', {
      params,
    });
    return { items: res.data.data, meta: res.data.meta };
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchStudentLedgerThunk = createAsyncThunk<
  {
    invoices: FeeInvoice[];
    yearlyBreakdown: Array<{
      academicYear: string;
      billed: number;
      paid: number;
      due: number;
      invoiceCount: number;
    }>;
    totals: { billed: number; paid: number; due: number };
  },
  string,
  { rejectValue: string }
>('fee/fetchLedger', async (studentId, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<
      ApiEnvelope<{
        invoices: FeeInvoice[];
        yearlyBreakdown: Array<{
          academicYear: string;
          billed: number;
          paid: number;
          due: number;
          invoiceCount: number;
        }>;
        totals: { billed: number; paid: number; due: number };
      }>
    >(`/fees/students/${studentId}/ledger`);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchFeeReportsThunk = createAsyncThunk<
  FeeReportData,
  { year?: number } | undefined,
  { rejectValue: string }
>('fee/fetchReports', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<FeeReportData>>('/fees/reports', {
      params,
    });
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});
