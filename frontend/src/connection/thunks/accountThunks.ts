import { createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '@/connection/apiClient';
import type { ApiEnvelope, Expense, PaginationMeta } from '@/types';
import { extractErrorMessage } from '@/utils/helpers';

export interface AccountsSummaryData {
  year: number;
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  monthly: Array<{
    month: number;
    label: string;
    income: number;
    expense: number;
  }>;
  cashBook: Array<{
    id: string;
    date: string;
    type: 'INCOME' | 'EXPENSE';
    category: string;
    description: string;
    mode: string;
    amount: number;
  }>;
}

export const fetchExpensesThunk = createAsyncThunk<
  { items: Expense[]; meta: PaginationMeta | null },
  { page?: number; search?: string; category?: string } | undefined,
  { rejectValue: string }
>('account/fetchExpenses', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<Expense[]>>('/expenses', { params });
    return { items: res.data.data, meta: res.data.meta };
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const createExpenseThunk = createAsyncThunk<
  Expense,
  {
    category: string;
    amount: number;
    date: string;
    description?: string;
    paidMode: string;
    reference?: string;
  },
  { rejectValue: string }
>('account/createExpense', async (payload, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<Expense>>('/expenses', payload);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const deleteExpenseThunk = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>('account/deleteExpense', async (id, { rejectWithValue }) => {
  try {
    await apiClient.delete(`/expenses/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchAccountsSummaryThunk = createAsyncThunk<
  AccountsSummaryData,
  { year?: number } | undefined,
  { rejectValue: string }
>('account/fetchSummary', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<AccountsSummaryData>>(
      '/expenses/accounts-summary',
      { params }
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});
