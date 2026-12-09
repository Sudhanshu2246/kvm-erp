import { createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '@/connection/apiClient';
import type { ApiEnvelope, ManagedUser, PaginationMeta, UserRole } from '@/types';
import { extractErrorMessage } from '@/utils/helpers';

export const fetchUsersThunk = createAsyncThunk<
  { items: ManagedUser[]; meta: PaginationMeta | null },
  { page?: number; search?: string; role?: string } | undefined,
  { rejectValue: string }
>('user/fetchList', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<ManagedUser[]>>('/users', { params });
    return { items: res.data.data, meta: res.data.meta };
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const createUserThunk = createAsyncThunk<
  ManagedUser,
  { name: string; email: string; password: string; role: UserRole },
  { rejectValue: string }
>('user/create', async (payload, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<ManagedUser>>('/users', payload);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const updateUserThunk = createAsyncThunk<
  ManagedUser,
  { id: string; name?: string; email?: string; role?: UserRole; password?: string },
  { rejectValue: string }
>('user/update', async ({ id, ...body }, { rejectWithValue }) => {
  try {
    const res = await apiClient.patch<ApiEnvelope<ManagedUser>>(`/users/${id}`, body);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const toggleUserStatusThunk = createAsyncThunk<
  ManagedUser,
  { id: string; isActive: boolean },
  { rejectValue: string }
>('user/toggleStatus', async ({ id, isActive }, { rejectWithValue }) => {
  try {
    const res = await apiClient.patch<ApiEnvelope<ManagedUser>>(
      `/users/${id}/status`,
      { isActive }
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const deleteUserThunk = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>('user/delete', async (id, { rejectWithValue }) => {
  try {
    await apiClient.delete(`/users/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});
