import { createAsyncThunk } from '@reduxjs/toolkit';
import { apiClient } from '@/connection/apiClient';
import type { ApiEnvelope, PaginationMeta, Student } from '@/types';
import { extractErrorMessage } from '@/utils/helpers';

export interface StudentListParams {
  page?: number;
  limit?: number;
  search?: string;
  classId?: string;
  sectionId?: string;
  status?: string;
}

export const fetchStudentsThunk = createAsyncThunk<
  { items: Student[]; meta: PaginationMeta | null },
  StudentListParams | undefined,
  { rejectValue: string }
>('student/fetchList', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<Student[]>>('/students', {
      params,
    });
    return { items: res.data.data, meta: res.data.meta };
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const fetchStudentDetailThunk = createAsyncThunk<
  Student,
  string,
  { rejectValue: string }
>('student/fetchDetail', async (id, { rejectWithValue }) => {
  try {
    const res = await apiClient.get<ApiEnvelope<Student>>(`/students/${id}`);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const createStudentThunk = createAsyncThunk<
  Student,
  FormData,
  { rejectValue: string }
>('student/create', async (formData, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<Student>>('/students', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const updateStudentThunk = createAsyncThunk<
  Student,
  { id: string; formData: FormData },
  { rejectValue: string }
>('student/update', async ({ id, formData }, { rejectWithValue }) => {
  try {
    const res = await apiClient.patch<ApiEnvelope<Student>>(
      `/students/${id}`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const deleteStudentThunk = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>('student/delete', async (id, { rejectWithValue }) => {
  try {
    await apiClient.delete(`/students/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const uploadStudentDocumentThunk = createAsyncThunk<
  void,
  { studentId: string; formData: FormData },
  { rejectValue: string }
>('student/uploadDocument', async ({ studentId, formData }, { dispatch, rejectWithValue }) => {
  try {
    await apiClient.post(`/students/${studentId}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    await dispatch(fetchStudentDetailThunk(studentId));
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const promoteStudentsThunk = createAsyncThunk<
  { updatedCount: number },
  {
    studentIds: string[];
    targetClassId?: string;
    targetSectionId?: string;
    markPassedOut?: boolean;
  },
  { rejectValue: string }
>('student/promote', async (payload, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<ApiEnvelope<{ updatedCount: number }>>(
      '/students/promote',
      payload
    );
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const importStudentsThunk = createAsyncThunk<
  { imported: number; errors: Array<{ row: number; message: string }> },
  FormData,
  { rejectValue: string }
>('student/import', async (formData, { rejectWithValue }) => {
  try {
    const res = await apiClient.post<
      ApiEnvelope<{ imported: number; errors: Array<{ row: number; message: string }> }>
    >('/students/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const exportStudentsThunk = createAsyncThunk<
  void,
  { classId?: string; status?: string } | undefined,
  { rejectValue: string }
>('student/export', async (params, { rejectWithValue }) => {
  try {
    const res = await apiClient.get('/students/export', {
      params,
      responseType: 'blob',
    });
    const url = URL.createObjectURL(res.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'kamla-vidya-mandir-students.xlsx';
    link.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});
