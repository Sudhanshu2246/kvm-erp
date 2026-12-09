import { createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '@/connection/apiClient';
import type { ApiEnvelope, AuditLog, PaginationMeta } from '@/types';
import { extractErrorMessage } from '@/utils/helpers';

export const fetchSettingsThunk = createAsyncThunk<
  Record<string, string>,
  void,
  { rejectValue: string }
>('setting/fetch', async (_, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<Record<string, string>>>('/settings');
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const updateSettingsThunk = createAsyncThunk<
  Record<string, string>,
  Record<string, string>,
  { rejectValue: string }
>('setting/update', async (settings, { rejectWithValue }) => {
  try {
    const res = await apiClient.put<ApiEnvelope<Record<string, string>>>('/settings', {
      settings,
    });
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchAuditLogsThunk = createAsyncThunk<
  { items: AuditLog[]; meta: PaginationMeta | null },
  { page?: number; entity?: string } | undefined,
  { rejectValue: string }
>('setting/fetchAuditLogs', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<AuditLog[]>>('/audit-logs', {
      params,
    });
    return { items: res.data.data, meta: res.data.meta };
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});
