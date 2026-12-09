import { createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '@/connection/apiClient';
import type { ApiEnvelope, DayOfWeek, Period, TimetableEntry } from '@/types';
import { extractErrorMessage } from '@/utils/helpers';

export interface TimetableViewData {
  academicYearId: string;
  days: DayOfWeek[];
  periods: Period[];
  entries: TimetableEntry[];
  class?: { id: string; name: string };
  section?: { id: string; name: string };
  teacher?: { id: string; name: string; employeeId: string; designation: string };
}

export const fetchPeriodsThunk = createAsyncThunk<
  Period[],
  void,
  { rejectValue: string }
>('timetable/fetchPeriods', async (_, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<Period[]>>('/timetable/periods');
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const createPeriodThunk = createAsyncThunk<
  Period,
  { name: string; order: number; startTime: string; endTime: string; isBreak?: boolean },
  { rejectValue: string }
>('timetable/createPeriod', async (payload, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<Period>>('/timetable/periods', payload);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const deletePeriodThunk = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>('timetable/deletePeriod', async (id, { rejectWithValue }) => {
  try {
    await apiClient.delete(`/timetable/periods/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchClassTimetableThunk = createAsyncThunk<
  TimetableViewData,
  { classId: string; sectionId: string },
  { rejectValue: string }
>('timetable/fetchClass', async ({ classId, sectionId }, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<TimetableViewData>>(
      `/timetable/class/${classId}/${sectionId}`
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchTeacherTimetableThunk = createAsyncThunk<
  TimetableViewData,
  string,
  { rejectValue: string }
>('timetable/fetchTeacher', async (teacherId, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<TimetableViewData>>(
      `/timetable/teacher/${teacherId}`
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchMyScheduleThunk = createAsyncThunk<
  TimetableViewData,
  void,
  { rejectValue: string }
>('timetable/fetchMySchedule', async (_, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<TimetableViewData>>(
      '/timetable/my-schedule'
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const createTimetableEntryThunk = createAsyncThunk<
  TimetableEntry,
  {
    classId: string;
    sectionId: string;
    dayOfWeek: DayOfWeek;
    periodId: string;
    subjectId: string;
    teacherId: string;
    room?: string;
  },
  { rejectValue: string }
>('timetable/createEntry', async (payload, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<TimetableEntry>>(
      '/timetable/entries',
      payload
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const deleteTimetableEntryThunk = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>('timetable/deleteEntry', async (id, { rejectWithValue }) => {
  try {
    await apiClient.delete(`/timetable/entries/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const exportTimetablePdfThunk = createAsyncThunk<
  void,
  { classId?: string; sectionId?: string; teacherId?: string },
  { rejectValue: string }
>('timetable/exportPdf', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get('/timetable/export/pdf', {
      params,
      responseType: 'blob',
    });
    const url = URL.createObjectURL(res.data);
    window.open(url, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});
