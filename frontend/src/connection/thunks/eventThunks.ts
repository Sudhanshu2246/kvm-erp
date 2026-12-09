import { createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '@/connection/apiClient';
import type { ApiEnvelope, SchoolEvent, SchoolNotice, UserRole } from '@/types';
import { extractErrorMessage } from '@/utils/helpers';

export const fetchEventsThunk = createAsyncThunk<
  SchoolEvent[],
  void,
  { rejectValue: string }
>('event/fetchEvents', async (_, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<SchoolEvent[]>>(
      '/communications/events',
      { params: { limit: 100 } }
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const createEventThunk = createAsyncThunk<
  SchoolEvent,
  {
    title: string;
    description?: string;
    date: string;
    startTime?: string;
    endTime?: string;
    type: SchoolEvent['type'];
    audience?: UserRole[];
  },
  { rejectValue: string }
>('event/createEvent', async (payload, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<SchoolEvent>>(
      '/communications/events',
      payload
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const deleteEventThunk = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>('event/deleteEvent', async (id, { rejectWithValue }) => {
  try {
    await apiClient.delete(`/communications/events/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchNoticesThunk = createAsyncThunk<
  SchoolNotice[],
  void,
  { rejectValue: string }
>('event/fetchNotices', async (_, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<SchoolNotice[]>>(
      '/communications/notices',
      { params: { limit: 100 } }
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const createNoticeThunk = createAsyncThunk<
  SchoolNotice,
  { title: string; body: string; audienceRoles?: UserRole[] },
  { rejectValue: string }
>('event/createNotice', async (payload, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<SchoolNotice>>(
      '/communications/notices',
      payload
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const deleteNoticeThunk = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>('event/deleteNotice', async (id, { rejectWithValue }) => {
  try {
    await apiClient.delete(`/communications/notices/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});
