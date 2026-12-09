import { createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '@/connection/apiClient';
import type { ApiEnvelope, PaginationMeta, Teacher } from '@/types';
import { extractErrorMessage } from '@/utils/helpers';

export const fetchTeachersThunk = createAsyncThunk<
  { items: Teacher[]; meta: PaginationMeta | null },
  { page?: number; limit?: number; search?: string; status?: string } | undefined,
  { rejectValue: string }
>('teacher/fetchList', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<Teacher[]>>('/teachers', { params });
    return { items: res.data.data, meta: res.data.meta };
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchTeacherDetailThunk = createAsyncThunk<
  Teacher,
  string,
  { rejectValue: string }
>('teacher/fetchDetail', async (id, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<Teacher>>(`/teachers/${id}`);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchMyTeacherProfileThunk = createAsyncThunk<
  Teacher,
  void,
  { rejectValue: string }
>('teacher/fetchMyProfile', async (_, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<Teacher>>('/teachers/me');
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const createTeacherThunk = createAsyncThunk<
  Teacher,
  FormData,
  { rejectValue: string }
>('teacher/create', async (formData, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<Teacher>>('/teachers', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const updateTeacherThunk = createAsyncThunk<
  Teacher,
  { id: string; formData: FormData },
  { rejectValue: string }
>('teacher/update', async ({ id, formData }, { rejectWithValue }) => {
  try {
    const res = await apiClient.patch<ApiEnvelope<Teacher>>(
      `/teachers/${id}`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const setTeacherSubjectsThunk = createAsyncThunk<
  void,
  { teacherId: string; subjectIds: string[] },
  { rejectValue: string }
>('teacher/setSubjects', async ({ teacherId, subjectIds }, { dispatch, rejectWithValue }) => {
  try {
    await apiClient.put(`/teachers/${teacherId}/subjects`, { subjectIds });
    await dispatch(fetchTeacherDetailThunk(teacherId));
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const addTeacherAssignmentThunk = createAsyncThunk<
  void,
  { teacherId: string; classId: string; sectionId: string; subjectId: string },
  { rejectValue: string }
>('teacher/addAssignment', async ({ teacherId, ...body }, { dispatch, rejectWithValue }) => {
  try {
    await apiClient.post(`/teachers/${teacherId}/assignments`, body);
    await dispatch(fetchTeacherDetailThunk(teacherId));
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const removeTeacherAssignmentThunk = createAsyncThunk<
  void,
  { teacherId: string; assignmentId: string },
  { rejectValue: string }
>('teacher/removeAssignment', async ({ teacherId, assignmentId }, { dispatch, rejectWithValue }) => {
  try {
    await apiClient.delete(`/teachers/${teacherId}/assignments/${assignmentId}`);
    await dispatch(fetchTeacherDetailThunk(teacherId));
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const deleteTeacherThunk = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>('teacher/delete', async (id, { rejectWithValue }) => {
  try {
    await apiClient.delete(`/teachers/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});
