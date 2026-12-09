import { createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '@/connection/apiClient';
import type { ApiEnvelope, AuthUser } from '@/types';
import { extractErrorMessage } from '@/utils/helpers';

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export const loginThunk = createAsyncThunk<
  { user: AuthUser; accessToken: string },
  LoginCredentials,
  { rejectValue: string }
>('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<
      ApiEnvelope<{ user: AuthUser; accessToken: string }>
    >('/auth/login', credentials);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Invalid credentials'));
  }
});

export const refreshSessionThunk = createAsyncThunk<
  { user: AuthUser; accessToken: string },
  void,
  { rejectValue: string }
>('auth/refresh', async (_, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<
      ApiEnvelope<{ user: AuthUser; accessToken: string }>
    >('/auth/refresh');
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Session expired'));
  }
});

export const logoutThunk = createAsyncThunk<void, void>(
  'auth/logout',
  async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Clear local session regardless of server response
    }
  }
);

export const changePasswordThunk = createAsyncThunk<
  string,
  { currentPassword: string; newPassword: string },
  { rejectValue: string }
>('auth/changePassword', async (payload, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<null>>(
      '/auth/change-password',
      payload
    );
    return res.data.message;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Failed to update password'));
  }
});
